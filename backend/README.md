# TeamFlow Backend

This is the first backend slice: a FastAPI task API backed by SQLite and SQLAlchemy. It implements task CRUD only. There are no users, projects, memberships, authentication, authorization, migrations, activity records, alerts, or PostgreSQL setup yet. Do not use it to store sensitive or shared team data.

## Run locally

From the repository root:

```sh
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API listens at `http://127.0.0.1:8000`. Interactive API documentation is at `http://127.0.0.1:8000/docs`.

The default SQLite file is `backend/teamflow.db` when the commands above are run from the `backend/` directory. Set `TEAMFLOW_DATABASE_URL` before starting Uvicorn to use a different SQLite file path.

## Run backend tests

Install the optional test dependencies and run the isolated API tests:

```sh
python -m pip install -r requirements-dev.txt
pytest
```

The tests use an in-memory SQLite database and do not write to the local development database file.

## Try the API

List tasks:

```sh
curl http://127.0.0.1:8000/tasks
```

Create a task:

```sh
curl -X POST http://127.0.0.1:8000/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title":"Plan demo","description":"Prepare the team demo","assignedTo":"Member 1","status":"To Do","priority":"Medium","dueDate":null}'
```

Update a task (replace `1` with an ID returned by the API):

```sh
curl -X PATCH http://127.0.0.1:8000/tasks/1 \
  -H 'Content-Type: application/json' \
  -d '{"status":"In Progress","assignedTo":"Member 2"}'
```

Delete a task:

```sh
curl -i -X DELETE http://127.0.0.1:8000/tasks/1
```

Task responses use the frontend JSON field names: `id`, `title`, `description`, `assignedTo`, `status`, `priority`, and `dueDate`. Supported statuses are `To Do`, `In Progress`, and `Done`; supported priorities are `Low`, `Medium`, and `High`.

## Local CORS

The API accepts browser requests from HTTP or HTTPS `localhost` and `127.0.0.1` origins on any port, including Vite's default port 5173 and its fallback ports. It does not enable credentialed CORS.

## Current limitations

- The API has no authentication or authorization. Anyone who can reach the server can read, modify, or delete its tasks.
- Data is stored in one local SQLite file and is not shared across machines.
- Tables are created automatically on startup; formal migrations are not set up.
- This is a learning/development slice, not a production deployment.

