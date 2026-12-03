# TeamFlow Architecture

## Current implementation

TeamFlow currently has a React/Vite client and a separate minimal FastAPI/SQLite task API. `src/main.jsx` mounts `App` into the root element. `App` still owns the frontend's in-memory task list and derives each Kanban column by filtering tasks by status; it does not call the API yet.

Task interactions flow through component props:

1. `TaskForm` collects and trims task data, applies basic required-field validation, and calls `onSave`.
2. `App` creates or updates the task in React state.
3. `TaskCard` displays a task and calls parent callbacks for edits, deletes, or status changes.
4. React rerenders the affected cards and columns from the updated state.

The backend exposes task CRUD endpoints and persists records in SQLite. The UI does not call those endpoints yet, so refreshing the frontend still restores its sample data.

## Current technology

- React with JavaScript.
- Vite development server and production bundler.
- Oxlint for linting.
- CSS without a UI framework.
- FastAPI, SQLAlchemy 2, and SQLite for the initial task-only backend.
- No router, API client integration, authentication, authorization, or migrations are present. Pytest is used for backend API tests; no frontend test framework is set up.

## Planned architecture

```text
Browser (React; not connected yet)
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

Before connecting the frontend or expanding the backend, settle the project/task API contract and review authentication/session design. Do not put database credentials or long-lived secrets in Vite environment variables; frontend build variables are visible to users.

## Design boundaries

- Task statuses and priorities are shared through `src/constants/taskOptions.js` to keep form choices and board columns consistent.
- Task titles, descriptions, and assignees are rendered as ordinary React text. Do not introduce raw HTML rendering for user-controlled text.
- Local task state is temporary and is not an authorization boundary.
- Future backend endpoints must derive the acting user from verified credentials and check project membership/role for every protected resource operation.

