# TeamFlow Architecture

## Current implementation

TeamFlow currently has a React/Vite client and a separate minimal FastAPI/SQLite task API. `src/main.jsx` mounts `App` into the root element. `App` loads tasks from the API, keeps the current response in React state, and derives each Kanban column by filtering tasks by status.

Task interactions flow through component props:

1. `TaskForm` collects and trims task data, applies basic required-field validation, and calls `onSave`.
2. `App` calls the task API for create/update and replaces the affected item with the server response after success.
3. `TaskCard` calls parent callbacks for edits, deletes, or status changes; `App` sends the corresponding API request.
4. React rerenders the board from server-confirmed state. On page load, `App` fetches the task list; refresh therefore restores persisted SQLite data.

The API base URL is centralized in `src/api/tasks.js`, with a localhost default that can be overridden by `VITE_API_BASE_URL`. API errors are surfaced in the UI; failed initial loads show a retry option instead of an empty board.

## Current technology

- React with JavaScript.
- Vite development server and production bundler.
- Oxlint for linting.
- CSS without a UI framework.
- FastAPI, SQLAlchemy 2, and SQLite for the initial task-only backend.
- No router, authentication, authorization, or migrations are present. The task API client is in `src/api/tasks.js`. Pytest is used for backend API tests; no frontend test framework is set up.

## Planned architecture

```text
Browser (React; task API client)
    |
    | JSON API (local development)
    v
FastAPI application (task endpoints; no authentication yet)
    |
    | SQLAlchemy
    v
SQLite (local development) → PostgreSQL (planned)
```

The browser should own presentation state only. The API must own authentication, authorization, input validation, and authoritative project/task state. Database access should be private to the backend and use least-privilege credentials from environment configuration.

Before expanding the backend, settle the project/task API contract and review authentication/session design. Do not put database credentials or long-lived secrets in Vite environment variables; frontend build variables are visible to users.

## Design boundaries

- Task statuses and priorities are shared through `src/constants/taskOptions.js` to keep form choices and board columns consistent.
- Task titles, descriptions, and assignees are rendered as ordinary React text. Do not introduce raw HTML rendering for user-controlled text.
- Local task state is temporary and is not an authorization boundary.
- Future backend endpoints must derive the acting user from verified credentials and check project membership/role for every protected resource operation.

