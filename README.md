# TeamFlow

TeamFlow is a project-management application for university students and student teams. This repository contains a React/Vite frontend connected to a FastAPI/SQLite API with basic account authentication.

## Current functionality

- View API-loaded tasks on a three-column Kanban board: To Do, In Progress, and Done.
- Create, edit, and delete tasks.
- Assign a task, add a description and deadline, and choose its priority and status.
- Move tasks between columns using the status selector.
- Use the board on narrow screens; columns stack on mobile.
- Register, sign in, and log out; task API requests use a short-lived bearer token.

The frontend loads tasks from the API and sends create, edit, status, and delete operations to it. The API stores users and tasks in a local SQLite database. Authentication is implemented, but tasks are not scoped to users: every authenticated account can access the same task collection. There are no roles or project membership checks yet.

## Requirements

- Node.js compatible with the installed Vite version.
- npm.
- Python 3.10+ and pip for the backend.

## Run locally

From the project directory:

```sh
npm install
npm run dev
```

Vite prints the local URL to open. To run the available checks:

```sh
npm run lint
npm run build
```

## Run tests

Run the frontend component tests from the project root:

```sh
npm test
```

Run the backend API and planning tests from the project root after creating the backend virtual environment and installing the backend and test dependencies:

```sh
cd backend
source .venv/bin/activate
python -m pip install -r requirements.txt -r requirements-dev.txt
python -m pytest -q
```

The backend tests use an in-memory SQLite database and do not write to the development database. See [backend/README.md](./backend/README.md) for backend setup details.

## Run the backend

The backend has separate setup and API instructions in [backend/README.md](./backend/README.md). In brief:

```sh
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
export TEAMFLOW_JWT_SECRET="$(python -c 'import secrets; print(secrets.token_urlsafe(48))')"
uvicorn app.main:app --reload
```

Keep the same secret in the backend shell across restarts; changing it invalidates issued tokens. Open `http://127.0.0.1:8000/docs` to explore the API.

## Run frontend and backend together

Run the backend in one terminal using the commands above. In a second terminal, from the repository root, run:

```sh
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`). The frontend API client uses `http://127.0.0.1:8000` by default; override it in a frontend `.env.local` with `VITE_API_BASE_URL` if needed.

To verify persistence, create a task in the UI and refresh the browser page. The task is reloaded from SQLite. The default database file is `backend/teamflow.db`.

## Project layout

- `src/App.jsx` owns task state and renders the Kanban board.
- `src/components/TaskCard.jsx` displays a task and exposes task actions.
- `src/components/TaskForm.jsx` validates and submits task edits.
- `src/constants/taskOptions.js` centralizes supported statuses and priorities.
- `src/api/tasks.js` centralizes the API base URL and task requests.
- `src/App.css` and `src/index.css` contain application and global styles.

## Security status

This is not a production-ready multi-user application. Argon2id password hashes and signed, expiring JWTs protect API access from anonymous callers, but all signed-in users share all tasks. The frontend stores its bearer token in `localStorage`, so an XSS bug could expose it; keep user text safely rendered and do not add raw HTML rendering. There is no rate limiting, email verification, password reset, role-based access, or production secret management. Keep the API local and do not use sensitive data.

See [SECURITY.md](./SECURITY.md), [THREAT_MODEL.md](./THREAT_MODEL.md), and [SECURITY_TESTS.md](./SECURITY_TESTS.md) for the current security scope and planned controls.

## Development documentation

- [PROJECT_STATUS.md](./PROJECT_STATUS.md) — audit findings and implementation status.
- [TEAM_TASK_ALLOCATION.md](./TEAM_TASK_ALLOCATION.md) — flexible ownership, dependencies, and integration checkpoints for the five-person team.
- [ARCHITECTURE.md](./ARCHITECTURE.md) — current frontend design and target architecture.
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — implemented SQLite task table and proposed future data model.
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) — implemented task endpoints and planned future routes.
- [LEARNING_LOG.md](./LEARNING_LOG.md) — engineering and application-security concepts.

