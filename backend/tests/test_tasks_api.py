import json
from datetime import datetime, timedelta, timezone

import jwt
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import main
from app.auth import JWT_ALGORITHM, JWT_ISSUER
from app.database import Base
from app.llm import PlanningProviderError
from app.models import User


@pytest.fixture
def test_session_local(monkeypatch):
    test_secret = "test-secret-with-more-than-thirty-two-characters"
    monkeypatch.setenv("TEAMFLOW_JWT_SECRET", test_secret)
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    test_session_factory = sessionmaker(
        bind=test_engine,
        autoflush=False,
        expire_on_commit=False,
    )
    monkeypatch.setattr(main, "engine", test_engine)
    yield test_session_factory
    test_engine.dispose()


@pytest.fixture
def unauthenticated_client(test_session_local):
    def override_get_db():
        with test_session_local() as session:
            yield session

    main.app.dependency_overrides[main.get_db] = override_get_db
    try:
        with TestClient(main.app) as test_client:
            yield test_client
    finally:
        main.app.dependency_overrides.pop(main.get_db, None)


@pytest.fixture
def client(unauthenticated_client):
    response = unauthenticated_client.post(
        "/auth/register",
        json={
            "name": "Test User",
            "email": "test@example.com",
            "password": "correct horse battery",
        },
    )
    assert response.status_code == 201
    token_response = unauthenticated_client.post(
        "/auth/login",
        json={"email": "test@example.com", "password": "correct horse battery"},
    )
    assert token_response.status_code == 200
    unauthenticated_client.headers["Authorization"] = (
        f"Bearer {token_response.json()['access_token']}"
    )
    return unauthenticated_client


def test_register_stores_password_hash_and_returns_safe_user(
    unauthenticated_client,
    test_session_local,
):
    response = unauthenticated_client.post(
        "/auth/register",
        json={
            "name": " Test User ",
            "email": " Test@Example.com ",
            "password": "correct horse battery",
        },
    )

    assert response.status_code == 201
    assert response.json() == {
        "id": 1,
        "name": "Test User",
        "email": "test@example.com",
    }
    assert "password" not in response.text
    assert "password_hash" not in response.text

    with test_session_local() as db:
        user = db.scalar(select(User).where(User.email == "test@example.com"))
        assert user is not None
        assert user.password_hash.startswith("$argon2id$")
        assert user.password_hash != "correct horse battery"
        assert "correct horse battery" not in user.password_hash


def test_backend_requires_a_jwt_secret(monkeypatch):
    monkeypatch.delenv("TEAMFLOW_JWT_SECRET", raising=False)

    with pytest.raises(RuntimeError, match="TEAMFLOW_JWT_SECRET must be set"):
        main.get_jwt_secret()


def test_registration_validation_does_not_reflect_plaintext_password(unauthenticated_client):
    response = unauthenticated_client.post(
        "/auth/register",
        json={
            "name": "Test User",
            "email": "test@example.com",
            "password": "pwXYZ",
        },
    )

    assert response.status_code == 422
    assert "pwXYZ" not in response.text
    assert "at least 8 characters" in response.text


def test_register_rejects_duplicate_email(unauthenticated_client):
    user_data = {
        "name": "Test User",
        "email": "test@example.com",
        "password": "correct horse battery",
    }
    assert unauthenticated_client.post("/auth/register", json=user_data).status_code == 201
    duplicate = {**user_data, "email": "TEST@example.com"}
    assert unauthenticated_client.post("/auth/register", json=duplicate).status_code == 409


def test_login_returns_bearer_token_for_correct_password(unauthenticated_client):
    unauthenticated_client.post(
        "/auth/register",
        json={
            "name": "Test User",
            "email": "test@example.com",
            "password": "correct horse battery",
        },
    )

    response = unauthenticated_client.post(
        "/auth/login",
        json={"email": "TEST@example.com", "password": "correct horse battery"},
    )

    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"
    assert response.json()["expires_in"] == 3600
    assert unauthenticated_client.get(
        "/tasks",
        headers={"Authorization": f"Bearer {response.json()['access_token']}"},
    ).status_code == 200


def test_login_rejects_incorrect_password(unauthenticated_client):
    unauthenticated_client.post(
        "/auth/register",
        json={
            "name": "Test User",
            "email": "test@example.com",
            "password": "correct horse battery",
        },
    )

    response = unauthenticated_client.post(
        "/auth/login",
        json={"email": "test@example.com", "password": "incorrect password"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_task_crud_and_frontend_json_shape(client):
    assert client.get("/tasks").json() == []

    created_response = client.post(
        "/tasks",
        json={
            "title": "  Plan demo  ",
            "description": "Prepare the team demo",
            "assignedTo": " Member 1 ",
            "status": "To Do",
            "priority": "Medium",
            "dueDate": "",
        },
    )

    assert created_response.status_code == 201
    task = created_response.json()
    assert task == {
        "id": 1,
        "title": "Plan demo",
        "description": "Prepare the team demo",
        "assignedTo": "Member 1",
        "status": "To Do",
        "priority": "Medium",
        "dueDate": None,
    }

    updated_response = client.patch(
        f"/tasks/{task['id']}",
        json={"status": "In Progress", "assignedTo": "Member 2"},
    )
    assert updated_response.status_code == 200
    assert updated_response.json()["status"] == "In Progress"
    assert updated_response.json()["assignedTo"] == "Member 2"

    assert client.get("/tasks").json()[0]["id"] == task["id"]
    assert client.delete(f"/tasks/{task['id']}").status_code == 204
    assert client.get("/tasks").json() == []


@pytest.mark.parametrize(
    "payload",
    [
        {"title": "Invalid status", "assignedTo": "Member 1", "status": "Doing"},
        {"title": "Invalid priority", "assignedTo": "Member 1", "priority": "Urgent"},
        {"title": "   ", "assignedTo": "Member 1"},
        {"title": "Unexpected field", "assignedTo": "Member 1", "projectId": 10},
    ],
)
def test_create_rejects_invalid_task_data(client, payload):
    assert client.post("/tasks", json=payload).status_code == 422


def test_patch_rejects_empty_or_null_updates_and_reports_missing_tasks(client):
    assert client.patch("/tasks/1", json={}).status_code == 422
    assert client.patch("/tasks/1", json={"title": None}).status_code == 422
    assert client.patch("/tasks/1", json={"status": "Done"}).status_code == 404
    assert client.delete("/tasks/1").status_code == 404


def test_cors_allows_local_vite_ports_but_not_unrelated_origins(client):
    local_response = client.options(
        "/tasks",
        headers={
            "Origin": "http://localhost:5174",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization",
        },
    )
    assert local_response.status_code == 200
    assert local_response.headers["access-control-allow-origin"] == "http://localhost:5174"
    assert "authorization" in local_response.headers["access-control-allow-headers"].lower()

    external_response = client.options(
        "/tasks",
        headers={
            "Origin": "https://example.invalid",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert external_response.status_code == 400
    assert "access-control-allow-origin" not in external_response.headers


@pytest.mark.parametrize(
    ("method", "path", "payload"),
    [
        ("GET", "/tasks", None),
        ("POST", "/tasks", {"title": "Task", "assignedTo": "Test User"}),
        ("POST", "/tasks", {}),
        ("PATCH", "/tasks/1", {"status": "Done"}),
        ("DELETE", "/tasks/1", None),
    ],
)
@pytest.mark.parametrize("token", [None, "garbage-token"])
def test_task_routes_reject_missing_and_invalid_tokens(
    unauthenticated_client,
    method,
    path,
    payload,
    token,
):
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    response = unauthenticated_client.request(
        method,
        path,
        json=payload,
        headers=headers,
    )

    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"


def test_generate_plan_validates_and_assigns_provider_output(client, monkeypatch):
    received_briefs = []
    raw_plan = json.dumps(
        {
            "tasks": [
                {
                    "title": "Build API",
                    "estimate_hrs": 3,
                    "required_skills": ["Python"],
                }
            ]
        }
    )

    def fake_generate_plan_text(brief):
        received_briefs.append(brief)
        return raw_plan

    monkeypatch.setattr(main, "generate_plan_text", fake_generate_plan_text)
    response = client.post(
        "/projects/42/generate-plan",
        json={
            "brief": " Build a task API ",
            "members": [
                {
                    "id": 7,
                    "name": "Alex",
                    "skills": ["python"],
                    "capacity_hrs": 10,
                    "current_load_hrs": 0,
                }
            ],
        },
    )

    assert response.status_code == 200
    result = response.json()
    assert received_briefs == ["Build a task API"]
    assert result["project_id"] == 42
    assert result["status"] == "ready"
    assert result["tasks"][0]["assignment"]["member_id"] == 7
    assert result["raw_text"] is None


@pytest.mark.parametrize(
    ("raw_text", "expected_error"),
    [
        ("not JSON", "LLM response was not valid JSON."),
        (
            '{"tasks":[{"title":"Build API","estimate_hrs":"many"}]}',
            "LLM response did not match the task-plan schema",
        ),
        (
            '{"tasks":[{"title":"Build API","estimate_hrs":2,'
            '"dependencies":["Unknown"]}]}',
            'Task "Build API" depends on unknown task "Unknown".',
        ),
    ],
)
def test_generate_plan_returns_manual_review_for_invalid_provider_output(
    client,
    monkeypatch,
    raw_text,
    expected_error,
):
    monkeypatch.setattr(main, "generate_plan_text", lambda _brief: raw_text)

    response = client.post(
        "/projects/42/generate-plan",
        json={
            "brief": "Build a task API",
            "members": [
                {
                    "id": 7,
                    "name": "Alex",
                    "skills": [],
                    "capacity_hrs": 10,
                    "current_load_hrs": 0,
                }
            ],
        },
    )

    assert response.status_code == 200
    result = response.json()
    assert result["status"] == "manual_review"
    assert result["tasks"] == []
    assert result["raw_text"] == raw_text
    assert expected_error in result["error"]


def test_generate_plan_requires_authentication(unauthenticated_client, monkeypatch):
    def fail_generation(_brief):
        pytest.fail("Provider should not be called without authentication")

    monkeypatch.setattr(main, "generate_plan_text", fail_generation)

    response = unauthenticated_client.post(
        "/projects/42/generate-plan",
        json={
            "brief": "Build a task API",
            "members": [
                {
                    "id": 7,
                    "name": "Alex",
                    "skills": [],
                    "capacity_hrs": 10,
                    "current_load_hrs": 0,
                }
            ],
        },
    )

    assert response.status_code == 401


def test_generate_plan_reports_missing_provider_configuration(client, monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)

    response = client.post(
        "/projects/42/generate-plan",
        json={
            "brief": "Build a task API",
            "members": [
                {
                    "id": 7,
                    "name": "Alex",
                    "skills": [],
                    "capacity_hrs": 10,
                    "current_load_hrs": 0,
                }
            ],
        },
    )

    assert response.status_code == 503
    assert "OPENAI_API_KEY" in response.json()["detail"]


def test_generate_plan_reports_provider_failure(client, monkeypatch):
    def fail_generation(_brief):
        raise PlanningProviderError("provider unavailable")

    monkeypatch.setattr(main, "generate_plan_text", fail_generation)

    response = client.post(
        "/projects/42/generate-plan",
        json={
            "brief": "Build a task API",
            "members": [
                {
                    "id": 7,
                    "name": "Alex",
                    "skills": [],
                    "capacity_hrs": 10,
                    "current_load_hrs": 0,
                }
            ],
        },
    )

    assert response.status_code == 502
    assert response.json()["detail"] == (
        "The planning provider request failed. Please try again."
    )


def test_task_routes_reject_expired_token(unauthenticated_client):
    expired_token = jwt.encode(
        {
            "sub": "1",
            "iss": JWT_ISSUER,
            "iat": datetime.now(timezone.utc) - timedelta(hours=2),
            "exp": datetime.now(timezone.utc) - timedelta(hours=1),
        },
        "test-secret-with-more-than-thirty-two-characters",
        algorithm=JWT_ALGORITHM,
    )

    response = unauthenticated_client.get(
        "/tasks",
        headers={"Authorization": f"Bearer {expired_token}"},
    )

    assert response.status_code == 401
