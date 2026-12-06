# TeamFlow Architecture

## Current implementation

TeamFlow currently has a React/Vite client and a FastAPI/SQLite API. `src/main.jsx` mounts React Router and the auth provider; the board route is protected. `App` loads tasks from the API, keeps the current response in React state, and derives each Kanban column by filtering tasks by status.

Task interactions flow through component props:

1. `TaskForm` collects and trims task data, applies basic required-field validation, and calls `onSave`.
2. `App` calls the task API for create/update and replaces the affected item with the server response after success.
3. `TaskCard` calls parent callbacks for edits, deletes, or status changes; `App` sends the corresponding API request.
4. React rerenders the board from server-confirmed state. On page load, `App` fetches the task list; refresh therefore restores persisted SQLite data.

The API base URL is centralized in `src/api/tasks.js`, with a localhost default that can be overridden by `VITE_API_BASE_URL`. The auth provider stores the JWT in localStorage; the API client attaches it as a bearer token to each task request. A task API `401` clears auth state and redirects to login. API errors are surfaced in the UI; failed initial loads show a retry option instead of an empty board.

## Current technology

- React with JavaScript.
- Vite development server and production bundler.
- Oxlint for linting.
- CSS without a UI framework.
- FastAPI, SQLAlchemy 2, and SQLite for the local user/task backend.
- OpenAI Python SDK is used server-side for optional brief-to-plan generation; the API validates model output with Pydantic and does not persist generated plans.
- React Router handles `/login`, `/register`, and the protected `/` board route. Pytest is used for backend API tests; no frontend test framework is set up.

## Planned architecture

```text
Browser (React Router; localStorage bearer token)
    |
    | JSON API (local development)
    v
FastAPI application (Argon2id registration; signed JWT login; protected task endpoints)
    |
    | SQLAlchemy
    v
SQLite (local development) → PostgreSQL (planned)

Authenticated plan request → FastAPI → OpenAI (brief only)
                          → Pydantic validation → local assignment scoring → API response
```

The browser owns presentation state only. The API validates identity tokens and task input; database access remains private to the backend. The current task collection is global to all authenticated users, so project ownership and per-user authorization are still required before shared use.

The JWT signing key is supplied to the backend through `TEAMFLOW_JWT_SECRET`; it must never be placed in a Vite environment variable because frontend build variables are visible to users. The localStorage token choice is a development-stage XSS risk.

Plan generation reads `OPENAI_API_KEY` from the backend environment. The brief is sent to OpenAI; roster details are only used by the local assignment algorithm. The endpoint treats `project_id` as a reference only and returns invalid provider output for manual review instead of persisting it.

## Design boundaries

- Task statuses and priorities are shared through `src/constants/taskOptions.js` to keep form choices and board columns consistent.
- Task titles, descriptions, and assignees are rendered as ordinary React text. Do not introduce raw HTML rendering for user-controlled text.
- Local task state is temporary and is not an authorization boundary.
- The backend verifies JWT signature, fixed algorithm, expiry, issuer, and user existence on every protected task request.
- Future backend endpoints must also check project membership/role for every protected resource operation.

