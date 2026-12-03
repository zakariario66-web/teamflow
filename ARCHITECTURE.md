# TeamFlow Architecture

## Current implementation

TeamFlow is currently a client-side React single-page application built with Vite. `src/main.jsx` mounts `App` into the root element. `App` owns the in-memory task list and derives each Kanban column by filtering tasks by status.

Task interactions flow through component props:

1. `TaskForm` collects and trims task data, applies basic required-field validation, and calls `onSave`.
2. `App` creates or updates the task in React state.
3. `TaskCard` displays a task and calls parent callbacks for edits, deletes, or status changes.
4. React rerenders the affected cards and columns from the updated state.

The UI does not call a backend. There is no persistence: refreshing the page restores the sample data.

## Current technology

- React with JavaScript.
- Vite development server and production bundler.
- Oxlint for linting.
- CSS without a UI framework.
- No router, API client, backend, database, or test framework is present.

## Target architecture (planned)

```text
Browser (React)
    |
    | HTTPS JSON API
    v
FastAPI application
    |
    | ORM/parameterized database operations
    v
PostgreSQL
```

The browser should own presentation state only. The API must own authentication, authorization, input validation, and authoritative project/task state. Database access should be private to the backend and use least-privilege credentials from environment configuration.

Before backend work, settle on the task/project API contract and agree whether authentication should use a same-site cookie-backed session or another reviewed design. Do not put database credentials or long-lived secrets in Vite environment variables; frontend build variables are visible to users.

## Design boundaries

- Task statuses and priorities are shared through `src/constants/taskOptions.js` to keep form choices and board columns consistent.
- Task titles, descriptions, and assignees are rendered as ordinary React text. Do not introduce raw HTML rendering for user-controlled text.
- Local task state is temporary and is not an authorization boundary.
- Future backend endpoints must derive the acting user from verified credentials and check project membership/role for every protected resource operation.

