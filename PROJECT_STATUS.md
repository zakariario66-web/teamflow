# TeamFlow Project Status

## Audit and verification

The initial read-only audit inspected the project structure, frontend source, configuration, installed top-level dependencies, and available build/lint commands before implementation.

- `npm run build`: passed after the frontend task-board phase.
- `npm run lint`: passed after the frontend task-board phase.
- `npm ls --depth=0`: dependencies are installed; React 19.3.1 and Vite 8.4.1 are present.
- Backend dependencies installed in `backend/.venv`; FastAPI, SQLAlchemy, and Uvicorn are available there.
- `backend/.venv/bin/python -m pytest -q`: 7 backend API tests passed.
- Local browser interaction: task creation, edit, delete, and status movement were manually verified.
- Frontend/backend end-to-end: created a task in the UI, refreshed, confirmed it loaded from temporary SQLite, and exercised update/delete.
- Temporary SQLite API smoke check: CRUD, validation errors, missing IDs, and localhost CORS behavior passed.
- No frontend test runner or frontend automated tests are present.
- No PostgreSQL configuration, migrations, or deployment/container configuration were found.
- Build and browser checks do not prove application security or production readiness.

## Current architecture

- **Frontend:** JavaScript React single-page application, built and served by Vite.
- **Entry point:** `src/main.jsx` mounts `App` into the HTML root under React `StrictMode`.
- **Main view:** `src/App.jsx` loads task state from the API, renders loading/error states, and renders the sidebar and three-column task board.
- **Components:** `NavItem` renders sidebar labels; `TaskCard` renders a task and its actions; `TaskForm` collects and validates task data.
- **Shared task values:** `src/constants/taskOptions.js` centralizes statuses and priorities.
- **Styling:** `src/App.css` and `src/index.css` provide app and global styles, including responsive board layout.
- **Backend:** `backend/app/` contains a FastAPI task API using SQLAlchemy and SQLite. It exposes `GET`, `POST`, `PATCH`, and `DELETE /tasks`.
- **Data:** Task state is loaded from the API. Successful create/update/delete operations are sent to the server; SQLite persistence survives page reloads.
- **Database:** The current backend creates only a `tasks` table at startup. PostgreSQL and migrations remain planned.

## What currently works

- The Vite production build succeeds and Oxlint reports no errors.
- The page renders a sidebar and Kanban columns for To Do, In Progress, and Done.
- Users can create, edit, delete, assign, describe, prioritize, and set a deadline for tasks.
- Users can move tasks between columns using the status selector.
- Column counts update from current task state, and empty columns show an empty state.
- The layout stacks columns and sidebar content on narrow screens.
- The prior white-screen compile issue was fixed by placing the JSX inside the `App` function.
- Task strings are rendered as ordinary React text, rather than raw HTML.
- The standalone backend validates task shape/status/priority, persists tasks in SQLite, and supports CRUD endpoints.
- CORS allows localhost and 127.0.0.1 origins on any port without credentials.
- The frontend uses the task API for initial load and mutations; backend errors are surfaced, and failed initial loads offer retry rather than showing an empty board.

## Missing functionality

- Dashboard metrics for project/task totals, completed, pending, overdue, recent activity, and project progress.
- Project creation/editing, persistent membership, and server-enforced project roles.
- Workload management and contribution reports based on persistent activity.
- PostgreSQL deployment path with migrations.
- Projects, users, memberships, comments, activity history, and other tables.
- Registration/login, password reset, session management, and server-enforced authorization.
- Frontend automated tests, broader backend security tests, and dependency/security scanning.
- Broader API error/recovery UX and automated frontend/API integration tests.
- Production deployment configuration and operational monitoring.

## Known issues and cleanup opportunities

- Sidebar items remain static paragraph labels. They do not navigate and are not keyboard-operable controls.
- Task data is still seeded in `App`; local changes reset when the page reloads.
- No frontend automated tests exist; backend tests currently cover the task API slice only.
- The HTML title and description are set to TeamFlow but require review as product wording evolves.
- The backend task API has no authentication or authorization; callers with network access can manage all records.
- SQLite tables are created with `create_all`; no migration or schema-upgrade workflow exists.

## Security concerns

- There is no authentication or authorization. The local API must not be exposed to untrusted networks or treated as a protected multi-user system.
- CORS is not an authorization boundary; direct HTTP clients can bypass browser CORS enforcement.
- Client-side validation is for usability only and can be bypassed. The API currently validates task fields but needs broader review as functionality grows.
- Every project/task read and write must have server-side membership and role checks to prevent IDOR and privilege escalation.
- Avoid raw HTML rendering for user-controlled task text.
- No cookies, tokens, project scoping, rate limits, security headers, audit logging, or dependency vulnerability checks are configured.
- The current checks are not a security assessment. No OWASP ZAP, Bandit, or dedicated dependency scan has been run.

## Recommended implementation order

1. **Complete frontend views:** add dashboard metrics, project selection and management, workload, activity, and contribution reporting.
2. **Stabilize frontend integration:** add automated UI/API integration tests and handle API failure/recovery cases.
3. **Design multi-user data model:** add reviewed project/user/membership relationships and migrations; plan the PostgreSQL transition.
4. **Authentication and authorization:** add modern password hashing, safe session design, server-side RBAC and ownership checks, rate limits, secure browser/API defaults, and security event logging.
5. **Security verification and operations:** add local security tests, dependency scans, documented backup/deployment practices, and review findings without treating passing tests as proof of security.

## Documentation

The current docs describe implemented functionality separately from planned work: `ARCHITECTURE.md`, `DATABASE_SCHEMA.md`, `API_DOCUMENTATION.md`, `SECURITY.md`, `SECURITY_TESTS.md`, `THREAT_MODEL.md`, and `LEARNING_LOG.md`. `TEAM_TASK_ALLOCATION.md` defines flexible human ownership and integration checkpoints for the five workstreams.
