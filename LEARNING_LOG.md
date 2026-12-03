# TeamFlow Learning Log

## Frontend task board: state, props, and safe rendering

### What problem this feature solves

The original page could only display a fixed list. The board now lets a user create, update, delete, assign, prioritize, describe, schedule, and move tasks between workflow statuses during the current page session.

### How it works

- `App` is the single source of truth for the task array, so all three columns stay consistent.
- `TaskForm` owns temporary form input. On submit it trims text and sends the task values to `App` through `onSave`.
- `TaskCard` receives one task through a prop and sends user actions back through callbacks.
- Column content is derived by filtering the task array by status. Changing status updates one task; React then renders it in the matching column.
- Supported status and priority values are shared from `src/constants/taskOptions.js`.

### User interaction and data flow

When the user creates or edits a task, the browser validates required fields and calls the parent callback. `App` updates in-memory React state and React rerenders the board. When a user changes status, edits, or deletes a card, that card sends the event to `App`.

The frontend does not yet send requests to the backend; its task edits remain in browser state and reset on refresh. The separate API stores its own task records in SQLite. The planned shared architecture is browser → FastAPI REST API → PostgreSQL; authentication and authorization must be designed before using shared or sensitive data.

### Security lessons

- React text interpolation renders task values as text. This helps prevent markup execution in these fields; do not replace it with raw HTML rendering.
- Client-side required fields and length limits improve the experience but are bypassable. The future API must repeat validation.
- A task identifier supplied by a browser is not proof of permission. The API must verify that the authenticated user belongs to the task's project and has the required role.
- A successful build or browser interaction check does not prove security. Add automated tests for server authorization and input handling when the backend exists.

### How to verify it

Run `npm run dev`, then create a task, change its status, edit it, and delete it. Confirm the card moves into the matching column and the counts update. Reload the page to observe that local changes reset. `npm run build` and `npm run lint` check compilation and linting, but not application security.

## Backend task API: validation, ORM, and CORS boundaries

### What problem this feature solves

The separate FastAPI service provides a first persistent task API using SQLite. It is not connected to the React app yet; it gives the team a backend endpoint to inspect and test before frontend integration.

### How it works

- FastAPI request models validate task lengths, statuses, priorities, and dates before route logic runs.
- SQLAlchemy maps the `Task` model to the `tasks` table and performs CRUD operations.
- SQLite stores the local records; the database file is created when the API starts.
- The API translates Python/database field names (`assigned_to`, `due_date`) to the frontend JSON names (`assignedTo`, `dueDate`).
- FastAPI's `/docs` page derives interactive documentation from the route and schema definitions.

### User interaction and data flow

At present, a user or developer sends JSON to `GET`, `POST`, `PATCH`, or `DELETE /tasks`, for example with `curl` or the `/docs` page. The API validates the request, updates SQLite through SQLAlchemy, and returns a JSON task response. The React app continues to use its own in-memory mock tasks; it does not yet send these requests.

### Security lessons

- Parameterized ORM operations avoid constructing SQL statements by concatenating request text.
- Server validation is authoritative for input shape, but it does not prove that the caller may access a task.
- This API has no login or authorization. Anyone who can reach it can manage every task; CORS only affects browsers and does not protect the endpoint from direct clients.
- Keep the service bound to localhost while unauthenticated. Do not use real private team data or expose it to a network.
- The default SQLite file is development storage and is not encrypted or backed up. The later shared product needs reviewed access control, PostgreSQL, migrations, and operational safeguards.

### How to verify it

From `backend/`, create and activate a virtual environment, install `requirements.txt`, and run `uvicorn app.main:app --reload`. Use `http://127.0.0.1:8000/docs` or the curl examples in `backend/README.md`. The local smoke check covered CRUD, invalid data, missing IDs, and CORS; it was not a security assessment.

