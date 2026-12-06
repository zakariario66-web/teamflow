from dotenv import load_dotenv

load_dotenv()

from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Path, Request, Response, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .auth import (
    ACCESS_TOKEN_MINUTES,
    create_access_token,
    get_current_user,
    get_jwt_secret,
    hash_password,
    verify_password,
    dummy_password_hash,
)
from .auth_schemas import LoginRequest, RegisterRequest, TokenRead, UserRead
from .database import Base, engine, get_db
from .llm import (
    PlanningConfigurationError,
    PlanningProviderError,
    generate_plan_text,
)
from .models import Task, User
from .planning import (
    GeneratePlanRequest,
    PlanGenerationResult,
    assign_tasks,
    parse_generated_plan,
)
from .schemas import TaskCreate, TaskRead, TaskUpdate


@asynccontextmanager
async def lifespan(_app: FastAPI):
    get_jwt_secret()
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="TeamFlow API",
    description="The TeamFlow task API with basic bearer-token authentication.",
    version="0.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.exception_handler(RequestValidationError)
async def handle_validation_error(
    _request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    errors = [
        {key: value for key, value in error.items() if key != "input"}
        for error in exc.errors()
    ]
    return JSONResponse(
        status_code=422,
        content=jsonable_encoder({"detail": errors}),
    )


def to_task_read(task: Task) -> TaskRead:
    return TaskRead(
        id=task.id,
        title=task.title,
        description=task.description,
        assignedTo=task.assigned_to,
        status=task.status,
        priority=task.priority,
        dueDate=task.due_date,
    )


@app.post(
    "/projects/{project_id}/generate-plan",
    response_model=PlanGenerationResult,
)
def generate_project_plan(
    project_id: Annotated[int, Path(gt=0)],
    payload: GeneratePlanRequest,
    _current_user: User = Depends(get_current_user),
) -> PlanGenerationResult:
    try:
        raw_text = generate_plan_text(payload.brief)
    except PlanningConfigurationError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(error),
        ) from error
    except PlanningProviderError:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The planning provider request failed. Please try again.",
        ) from None

    plan, validation_error = parse_generated_plan(raw_text)
    if plan is None:
        return PlanGenerationResult(
            project_id=project_id,
            status="manual_review",
            tasks=[],
            raw_text=raw_text,
            error=validation_error,
        )

    return PlanGenerationResult(
        project_id=project_id,
        status="ready",
        tasks=assign_tasks(plan, payload.members),
    )


@app.post(
    "/auth/register",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> UserRead:
    if db.scalar(select(User).where(User.email == payload.email)) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    user = User(
        name=payload.name,
        email=str(payload.email),
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        if db.scalar(select(User).where(User.email == payload.email)) is None:
            raise
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        ) from None
    db.refresh(user)
    return UserRead(id=user.id, name=user.name, email=user.email)


@app.post("/auth/login", response_model=TokenRead)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenRead:
    user = db.scalar(select(User).where(User.email == str(payload.email)))
    password_hash = user.password_hash if user is not None else dummy_password_hash
    if not verify_password(payload.password, password_hash) or user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return TokenRead(
        access_token=create_access_token(user.id),
        expires_in=ACCESS_TOKEN_MINUTES * 60,
    )


@app.get("/tasks", response_model=list[TaskRead])
def list_tasks(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> list[TaskRead]:
    tasks = db.scalars(select(Task).order_by(Task.id)).all()
    return [to_task_read(task) for task in tasks]


@app.post("/tasks", response_model=TaskRead, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> TaskRead:
    task = Task(
        title=payload.title,
        description=payload.description,
        assigned_to=payload.assignedTo,
        status=payload.status,
        priority=payload.priority,
        due_date=payload.dueDate,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return to_task_read(task)


@app.patch("/tasks/{task_id}", response_model=TaskRead)
def update_task(
    task_id: int,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> TaskRead:
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    field_mapping = {
        "assignedTo": "assigned_to",
        "dueDate": "due_date",
    }
    for field_name, value in payload.model_dump(exclude_unset=True).items():
        setattr(task, field_mapping.get(field_name, field_name), value)

    db.commit()
    db.refresh(task)
    return to_task_read(task)


@app.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> Response:
    task = db.get(Task, task_id)
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

    db.delete(task)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
