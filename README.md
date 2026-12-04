# TeamFlow

TeamFlow is a project-management application for university students and student teams. This repository contains a React/Vite frontend connected to a minimal FastAPI/SQLite task API.

## Current functionality

- View API-loaded tasks on a three-column Kanban board: To Do, In Progress, and Done.
- Create, edit, and delete tasks.
- Assign a task, add a description and deadline, and choose its priority and status.
- Move tasks between columns using the status selector.
- Use the board on narrow screens; columns stack on mobile.

The frontend loads tasks from the API and sends create, edit, status, and delete operations to it. The API stores tasks in a local SQLite database, so tasks remain after a page refresh while the backend is running. There are no users or project isolation yet.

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

The backend has Pytest API tests; the frontend does not have an automated test suite yet. See [backend/README.md](./backend/README.md) for the backend test command.

## Run the backend

The backend has separate setup and API instructions in [backend/README.md](./backend/README.md). In brief:

```sh
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

Open `http://127.0.0.1:8000/docs` to explore the API.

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

This is not a secure multi-user application. The local task API has no login or authorization; anyone who can reach the server can access its tasks. Do not expose it to untrusted networks or put private team data in it. React renders task values as text; keep that behavior and do not render user content with raw HTML. API validation is present for task fields, but authorization and production security controls are not.

See [SECURITY.md](./SECURITY.md), [THREAT_MODEL.md](./THREAT_MODEL.md), and [SECURITY_TESTS.md](./SECURITY_TESTS.md) for the current security scope and planned controls.

## Development documentation

- [PROJECT_STATUS.md](./PROJECT_STATUS.md) — audit findings and implementation status.
- [TEAM_TASK_ALLOCATION.md](./TEAM_TASK_ALLOCATION.md) — flexible ownership, dependencies, and integration checkpoints for the five-person team.
- [ARCHITECTURE.md](./ARCHITECTURE.md) — current frontend design and target architecture.
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — implemented SQLite task table and proposed future data model.
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) — implemented task endpoints and planned future routes.
- [LEARNING_LOG.md](./LEARNING_LOG.md) — engineering and application-security concepts.

