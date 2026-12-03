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

There is currently no frontend-to-backend request and no database write. Refreshing the page reloads the sample task list. The planned architecture is browser → FastAPI REST API → PostgreSQL; server validation and authorization must be added before using shared or sensitive data.

### Security lessons

- React text interpolation renders task values as text. This helps prevent markup execution in these fields; do not replace it with raw HTML rendering.
- Client-side required fields and length limits improve the experience but are bypassable. The future API must repeat validation.
- A task identifier supplied by a browser is not proof of permission. The API must verify that the authenticated user belongs to the task's project and has the required role.
- A successful build or browser interaction check does not prove security. Add automated tests for server authorization and input handling when the backend exists.

### How to verify it

Run `npm run dev`, then create a task, change its status, edit it, and delete it. Confirm the card moves into the matching column and the counts update. Reload the page to observe that local changes reset. `npm run build` and `npm run lint` check compilation and linting, but not application security.

