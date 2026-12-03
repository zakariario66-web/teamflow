# TeamFlow

TeamFlow is a project-management application for university students and student teams. This repository currently contains the React/Vite frontend; backend and persistent storage are not implemented yet.

## Current functionality

- View sample tasks on a three-column Kanban board: To Do, In Progress, and Done.
- Create, edit, and delete tasks.
- Assign a task, add a description and deadline, and choose its priority and status.
- Move tasks between columns using the status selector.
- Use the board on narrow screens; columns stack on mobile.

Task changes currently live only in React state and reset on reload. The sample tasks are local demo data, not shared records.

## Requirements

- Node.js compatible with the installed Vite version.
- npm.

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

There is not yet a test runner or automated test suite.

## Project layout

- `src/App.jsx` owns task state and renders the Kanban board.
- `src/components/TaskCard.jsx` displays a task and exposes task actions.
- `src/components/TaskForm.jsx` validates and submits task edits.
- `src/constants/taskOptions.js` centralizes supported statuses and priorities.
- `src/App.css` and `src/index.css` contain application and global styles.

## Security status

This is currently a client-only demo, not a secure multi-user application. It has no login, API, server-side authorization, or database. Do not put private team data in it. React renders task values as text; keep that behavior and do not render user content with raw HTML. Frontend validation improves usability but will not replace server-side validation once an API exists.

See [SECURITY.md](./SECURITY.md), [THREAT_MODEL.md](./THREAT_MODEL.md), and [SECURITY_TESTS.md](./SECURITY_TESTS.md) for the current security scope and planned controls.

## Development documentation

- [PROJECT_STATUS.md](./PROJECT_STATUS.md) — audit findings and implementation status.
- [TEAM_TASK_ALLOCATION.md](./TEAM_TASK_ALLOCATION.md) — flexible ownership, dependencies, and integration checkpoints for the five-person team.
- [ARCHITECTURE.md](./ARCHITECTURE.md) — current frontend design and target architecture.
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — proposed data model; not yet implemented.
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) — planned API contract; no API exists yet.
- [LEARNING_LOG.md](./LEARNING_LOG.md) — engineering and application-security concepts.

