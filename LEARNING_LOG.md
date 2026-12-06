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

When the user creates or edits a task, the browser validates required fields and calls the parent callback. `App` sends the request to FastAPI and updates React state only after a successful response. When a user changes status or deletes a card, that card sends the event to `App`, which makes the matching API request.

On initial load, `App` fetches tasks from the API. A loading state appears while the request is pending, and a failed request shows an error and retry control instead of an empty board. The API base URL is centralized in `src/api/tasks.js` and can be overridden with `VITE_API_BASE_URL`. SQLite persistence means a task remains after a page refresh while the local backend and database file are available.

### Security lessons

- React text interpolation renders task values as text. This helps prevent markup execution in these fields; do not replace it with raw HTML rendering.
- Client-side required fields and length limits improve the experience but are bypassable. The future API must repeat validation.
- A task identifier supplied by a browser is not proof of permission. The API currently requires a valid user token but still exposes the shared task collection to every authenticated user; project membership checks are a future requirement.
- A successful build or browser interaction check does not prove security. Add automated tests for server authorization and input handling when the backend exists.

### How to verify it

Run the backend and `npm run dev`, then create a task, change its status, edit it, and delete it. Confirm the card moves into the matching column and the counts update. Refresh the browser to confirm the task is reloaded from SQLite. `npm run build` and `npm run lint` check compilation and linting, but not application security.

## Backend task API: validation, ORM, and CORS boundaries

### What problem this feature solves

The FastAPI service provides a first persistent task API using SQLite, and the React app now uses it for task loading and changes.

### How it works

- FastAPI request models validate task lengths, statuses, priorities, and dates before route logic runs.
- SQLAlchemy maps the `Task` model to the `tasks` table and performs CRUD operations.
- SQLite stores the local records; the database file is created when the API starts.
- The API translates Python/database field names (`assigned_to`, `due_date`) to the frontend JSON names (`assignedTo`, `dueDate`).
- FastAPI's `/docs` page derives interactive documentation from the route and schema definitions.

### User interaction and data flow

The React app sends JSON to `GET`, `POST`, `PATCH`, and `DELETE /tasks` with an `Authorization: Bearer <token>` header. The API validates the request and token, updates SQLite through SQLAlchemy, and returns a JSON task response; React then reflects the server response. The same endpoints can also be explored with `curl` or the `/docs` page.

### Security lessons

- Parameterized ORM operations avoid constructing SQL statements by concatenating request text.
- Server validation is authoritative for input shape, but it does not prove that the caller may access a task.
- The task routes require a valid JWT, but there is no per-user or project authorization. Every authenticated user can manage every task; CORS alone would not protect the endpoint from direct clients.
- Keep the service bound to localhost and do not use real private team data or expose it to a network.
- The default SQLite file is development storage and is not encrypted or backed up. The later shared product needs reviewed access control, PostgreSQL, migrations, and operational safeguards.

### How to verify it

From `backend/`, create and activate a virtual environment, install `requirements.txt`, set `TEAMFLOW_JWT_SECRET` to a random value, and run `uvicorn app.main:app --reload`. In a second terminal at the repository root, run `npm run dev`. Use the UI and refresh after creating a task, or explore `http://127.0.0.1:8000/docs`. These checks are not a security assessment.

## Authentication: password hashes and bearer-token validation

### What problem this feature solves

Without authentication, any caller who can reach the API can modify tasks. Registration and login establish an identity, and protected routes reject requests that do not present a valid token. This phase intentionally does not limit users to their own tasks.

### How credentials and tokens flow

1. `/auth/register` validates name, email, and password and writes an Argon2id hash to the `users.password_hash` column. The response includes only the user's ID, name, and email.
2. `/auth/login` verifies the supplied password against the stored hash. It returns a signed HS256 JWT with a user ID subject, issuer, and 60-minute expiry.
3. After successful login, `AuthProvider` stores only the access token in browser `localStorage` under `teamflow_access_token`.
4. `src/api/tasks.js` reads that key and adds `Authorization: Bearer <token>` to every task request. It does not attach a token to login or registration.
5. FastAPI's shared `get_current_user` dependency rejects absent/malformed tokens, verifies the fixed HS256 algorithm, signature, issuer, expiration, and current user record, then protects every task route.
6. On a task `401`, the API client clears localStorage and dispatches an auth-expired event; the auth provider clears React state and the protected route redirects to `/login`. Logout clears the local copy and navigates to login.

The backend signing key comes from `TEAMFLOW_JWT_SECRET`, not the frontend environment. Changing the key invalidates outstanding tokens. The app currently has no token refresh/revocation endpoint, so a copied token remains valid until expiry.

### Security lessons and how to test

- Password hashes make database disclosure less useful, but password strength, hashing cost, rate limits, and safe recovery flows still matter. The server never stores or returns plaintext passwords.
- JWTs are signed, not encrypted. Their claims must not contain secrets; TLS is required outside local development.
- localStorage is accessible to JavaScript. An XSS flaw could steal the token, which is why user content must stay safely rendered. A production design should evaluate an HttpOnly cookie architecture and CSRF controls.
- Authentication is not authorization: any signed-in user can currently read/change all tasks. Do not put real multi-user data in this app until project ownership and access checks are implemented.
- `backend/tests/test_tasks_api.py` covers registration, stored password hashes, correct/incorrect login, and missing, garbage, and expired tokens against all task routes. Add account recovery, rate-limit, and per-project authorization tests in later phases.

## AI-assisted planning: validation, fallbacks, and deterministic assignment

### What problem this feature solves

Turning a project brief into a first-draft task list can help a team plan work faster. An LLM can suggest tasks and estimates, but its output is not trusted data and it does not know the team's real workload.

### How it works

- An authenticated caller posts a brief and a roster to `POST /projects/{project_id}/generate-plan`.
- `backend/app/llm.py` reads `OPENAI_API_KEY` from the backend environment and sends only the brief to OpenAI. The key stays out of the frontend; roster information stays local to the API.
- `backend/app/planning.py` parses JSON into Pydantic models, rejects unknown fields, validates task titles and estimates, and checks dependency names and cycles.
- Invalid JSON or invalid plan data becomes a `manual_review` response containing the exact provider text and a validation error. Nothing is saved or automatically added to the task board.
- For a valid plan, the backend assigns tasks greedily with `skill_match * 0.5 + free_capacity * 0.4 - current_load * 0.1`. Inputs are normalized to 0–1, each assignment updates the temporary workload, and members without enough remaining capacity are skipped.
- The route does not persist the plan. `project_id` is currently only a reference because project and membership tables do not exist yet.

### What happens on interaction and in the database

The client sends its brief and roster to the protected API. The API calls the provider, validates the response, computes suggested assignments, and returns JSON. It does not write to SQLite, create tasks, or verify project membership. The brief crosses a third-party trust boundary; callers should not put sensitive data into it.

### Security and reliability lessons

- A model's output must be treated as untrusted input even when the provider offers JSON mode. Schema validation protects the response shape, while dependency checks protect basic graph consistency; neither proves the plan is correct.
- Returning the raw response lets a person recover from malformed output without an API crash, but it should be reviewed before use.
- A caller-supplied roster can be inaccurate or manipulated. Suggested assignments are not authoritative workforce or access-control decisions.
- The API key must be set as `OPENAI_API_KEY` in the backend process, never in `VITE_` variables or source control. The provider may incur costs, so the endpoint should stay local until rate limiting and cost controls exist.

### How to test

Run `backend/.venv/bin/python -m pytest -q` from `backend/`. Planning tests mock the provider or verify missing-key behavior, so the suite never makes a live LLM call. They cover valid output, malformed/schema-invalid output, bad dependencies, exact scoring, greedy load updates, and capacity limits. For a manual API check, set the backend key, log in, then send a brief and roster to the endpoint using the bearer token; inspect both `ready` and `manual_review` response shapes.

