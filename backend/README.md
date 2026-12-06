# TeamFlow Backend

This backend provides account registration/login and task CRUD using FastAPI, SQLAlchemy, and SQLite. Passwords are stored as Argon2id hashes. Login returns a 60-minute JWT; every `/tasks` request requires a valid bearer token. All authenticated users currently share the same task collection: project ownership, membership, and roles are not implemented. Keep it local and do not use sensitive team data.

The authenticated `POST /projects/{project_id}/generate-plan` endpoint can also generate a task plan through OpenAI. It does not create projects or persist generated plans; `project_id` is only carried through the response for now.

## Run locally

From the repository root:

```sh
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
export TEAMFLOW_JWT_SECRET="$(python -c 'import secrets; print(secrets.token_urlsafe(48))')"
export OPENAI_API_KEY="your-provider-key"
# Optional; defaults to gpt-4o-mini:
export OPENAI_MODEL="gpt-4o-mini"
uvicorn app.main:app --reload
```

The API listens at `http://127.0.0.1:8000`. Interactive API documentation is at `http://127.0.0.1:8000/docs`. Keep the same secret in the backend shell across restarts; changing it invalidates all tokens issued with the previous secret. The server refuses to start if the secret is missing or shorter than 32 characters.

Set `OPENAI_API_KEY` in the backend shell before starting Uvicorn. Do not put it in frontend code, a `VITE_` variable, or a committed file. If it is absent, plan generation returns `503`; no key is needed for other endpoints. The planning brief is sent to OpenAI, while the roster supplied with the request is used only by the backend assignment algorithm and is not sent to the provider.

The default SQLite file is `backend/teamflow.db` when the commands above are run from the `backend/` directory. Set `TEAMFLOW_DATABASE_URL` before starting Uvicorn to use a different SQLite file path.

## Run backend tests

Install the optional test dependencies and run the isolated API tests:

```sh
python -m pip install -r requirements-dev.txt
pytest
```

The tests use an in-memory SQLite database and do not write to the local development database file.

## Try the API

Register a user and log in:

```sh
curl -X POST http://127.0.0.1:8000/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"name":"Test User","email":"test@example.com","password":"correct horse battery"}'

curl -X POST http://127.0.0.1:8000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"test@example.com","password":"correct horse battery"}'
```

Copy `access_token` from the login response and use it for each task request:

```sh
curl http://127.0.0.1:8000/tasks \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

For create, update, and delete, send the same authorization header:

```sh
curl -X POST http://127.0.0.1:8000/tasks \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"title":"Plan demo","description":"Prepare the team demo","assignedTo":"Test User"}'

curl -X PATCH http://127.0.0.1:8000/tasks/1 \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{"status":"In Progress"}'

curl -i -X DELETE http://127.0.0.1:8000/tasks/1 \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

Generate a plan with the same bearer token. `project_id` is currently a reference only; membership/existence is not checked because project storage is not implemented. Member capacity and current load are supplied by the caller:

```sh
curl -X POST http://127.0.0.1:8000/projects/42/generate-plan \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "brief":"Build a student team task board with login and a Kanban view.",
    "members":[
      {"id":1,"name":"Alex","skills":["Python","FastAPI"],"capacity_hrs":20,"current_load_hrs":4},
      {"id":2,"name":"Sam","skills":["React","CSS"],"capacity_hrs":16,"current_load_hrs":2}
    ]
  }'
```

The `ready` response contains validated task objects and deterministic suggested assignments. When the provider returns malformed JSON, schema-invalid tasks, or invalid dependencies, the endpoint responds with `status: "manual_review"`, an `error`, and the original `raw_text` so a person can edit it. This fallback is returned by the API; no plan is saved and there is not yet a frontend editing screen. Missing provider configuration returns `503`; provider failures return `502`.

Task responses use the frontend JSON field names: `id`, `title`, `description`, `assignedTo`, `status`, `priority`, and `dueDate`. Supported statuses are `To Do`, `In Progress`, and `Done`; supported priorities are `Low`, `Medium`, and `High`.

## Local CORS

The API accepts browser requests from HTTP or HTTPS `localhost` and `127.0.0.1` origins on any port, including Vite's default port 5173 and its fallback ports. It does not enable credentialed CORS.

## Current limitations

- Tasks are not associated with owners or projects; any authenticated user can read, modify, or delete every task.
- JWTs are stateless. Frontend logout clears its stored token but cannot revoke a copied token before its 60-minute expiry.
- Login/register rate limits, email verification, password reset, and account recovery are not implemented.
- Data is stored in one local SQLite file and is not shared across machines.
- Tables are created automatically on startup; formal migrations are not set up.
- The frontend stores the JWT in localStorage. An XSS vulnerability could steal it; this is a learning/development slice, not a production deployment.

