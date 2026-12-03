import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import main
from app.database import Base


@pytest.fixture
def client(monkeypatch):
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    test_session_local = sessionmaker(
        bind=test_engine,
        autoflush=False,
        expire_on_commit=False,
    )
    monkeypatch.setattr(main, "engine", test_engine)

    def override_get_db():
        with test_session_local() as session:
            yield session

    main.app.dependency_overrides[main.get_db] = override_get_db
    try:
        with TestClient(main.app) as test_client:
            yield test_client
    finally:
        main.app.dependency_overrides.pop(main.get_db, None)
        test_engine.dispose()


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
        },
    )
    assert local_response.status_code == 200
    assert local_response.headers["access-control-allow-origin"] == "http://localhost:5174"

    external_response = client.options(
        "/tasks",
        headers={
            "Origin": "https://example.invalid",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert external_response.status_code == 400
    assert "access-control-allow-origin" not in external_response.headers
