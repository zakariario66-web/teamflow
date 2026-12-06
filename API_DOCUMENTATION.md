# API Documentation

## Current endpoints

The FastAPI application exposes public registration/login endpoints and bearer-protected task endpoints at the API root. There is no `/api/v1` prefix in this first slice.

| Method | Route | Purpose | Success |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Create an account with an Argon2id password hash. | `201` with `id`, `name`, and `email`; never returns the password/hash. |
| `POST` | `/auth/login` | Verify credentials and issue a signed access token. | `200` with `access_token`, `token_type`, and `expires_in`. |
| `POST` | `/projects/{project_id}/generate-plan` | Generate and validate a task plan using OpenAI; requires bearer token. | `200` with `ready` tasks or `manual_review` and raw provider text. |
| `GET` | `/tasks` | List tasks ordered by ID. Requires bearer token. | `200` with a JSON array. |
| `POST` | `/tasks` | Create a task. Requires bearer token. | `201` with the created task. |
| `PATCH` | `/tasks/{task_id}` | Update supplied task fields. Requires bearer token. | `200` with the updated task. |
| `DELETE` | `/tasks/{task_id}` | Delete a task. Requires bearer token. | `204` with no body. |

Registration accepts `name`, `email`, and `password` (8–128 characters). Email is normalized to lowercase; duplicate email returns `409`. Login returns `401` with the same `Invalid email or password` message for an unknown email or incorrect password. Authentication failures on task routes return `401` and `WWW-Authenticate: Bearer`.

Send this header on every task API request after login:

```http
Authorization: Bearer <access_token>
```

The JWT is signed with HS256, expires after 60 minutes, and includes an issuer and user ID subject. The backend verifies the signature, fixed algorithm, issuer, expiration, and that the subject still maps to a user. `TEAMFLOW_JWT_SECRET` must be a random server-side value of at least 32 characters. There is no token refresh or server-side revocation endpoint; frontend logout removes the local token, while copied tokens remain usable until expiry.

All authenticated accounts currently share every task. The task table has no user/project ownership column; this phase does not implement roles or project membership.

## AI-assisted plan generation

`POST /projects/{project_id}/generate-plan` requires the same `Authorization: Bearer <access_token>` header as the task routes. The positive integer `project_id` is returned as a reference only; projects are not stored, existence and membership are not checked, and the result is not persisted.

Request body:

```json
{
  "brief": "Build a student team task board with login and a Kanban view.",
  "members": [
    {
      "id": 1,
      "name": "Alex",
      "skills": ["Python", "FastAPI"],
      "capacity_hrs": 20,
      "current_load_hrs": 4
    }
  ]
}
```

The brief is required (1–8000 characters). Provide 1–50 members with unique positive IDs, a name, optional skills, capacity hours, and current load hours. Only the brief is sent to OpenAI; member names, skills, capacity, and current load are used locally for assignment. Set the server-side `OPENAI_API_KEY` before starting the backend; `OPENAI_MODEL` is optional and defaults to `gpt-4o-mini`. Never put the key in frontend code or a `VITE_` variable.

Generated tasks are validated as an object containing 1–100 tasks. Each task requires a non-empty title and positive `estimate_hrs`; `dependencies` (other task titles) and `required_skills` are optional. Titles must be unique, dependencies must refer to existing tasks, and dependency cycles are rejected.

On valid output, `status` is `ready` and each task includes an `assignment` (or `null` if no member has enough remaining capacity). Assignment is deterministic and greedy, using `skill_match * 0.5 + free_capacity * 0.4 - current_load * 0.1`. These three inputs are normalized to 0–1; load is updated locally after each assignment. For malformed JSON, schema errors, or invalid dependencies, the endpoint responds with `status: "manual_review"`, an empty `tasks` array, the original `raw_text`, and an explanatory `error`. This provides a manual recovery path without crashing or storing an invalid plan. Missing OpenAI configuration returns `503`; provider failures return `502`; invalid request data returns `422`; missing/invalid authentication returns `401`.

The application is under `backend/`; see [backend/README.md](./backend/README.md) for setup and curl examples. FastAPI's interactive docs are available at `/docs` when the local server is running.

### Task request and response shape

JSON fields match the existing frontend task shape:

```json
{
  "id": 1,
  "title": "Design dashboard",
  "description": "",
  "assignedTo": "Member 5",
  "status": "To Do",
  "priority": "Medium",
  "dueDate": null
}
```

`title` and `assignedTo` are required for `POST`. `description` defaults to an empty string; `status` defaults to `To Do`; `priority` defaults to `Medium`; and `dueDate` is optional and may be `null` or an empty string (normalized to `null` in responses). `PATCH` accepts any subset of these fields. `id` is generated by the server.

Allowed statuses: `To Do`, `In Progress`, `Done`. Allowed priorities: `Low`, `Medium`, `High`. Invalid data returns FastAPI/Pydantic validation errors (`422`). Unknown task IDs return `404`.

## Planned resources

The following are not implemented yet. Review/version the contract before adding them:

| Method | Proposed route | Purpose |
| --- | --- | --- |
| `GET` | `/projects` | List projects available to the authenticated user. |
| `POST` | `/projects` | Create a project and its owner membership. |
| `GET` | `/projects/{project_id}` | Get project details after membership check. |
| `PATCH` | `/projects/{project_id}` | Update permitted project fields. |
| `GET` | `/projects/{project_id}/tasks` | List tasks within an authorized project. |
| `POST` | `/projects/{project_id}/tasks` | Create a task after validating project and assignee membership. |
| `GET` | `/projects/{project_id}/activity` | List authorized project activity. |

## Request and error conventions

- Validate shape, type, length, and allowed status/priority values on the server. Project/user relationships cannot yet be validated because those tables do not exist.
- Return safe, consistent error objects without stack traces, SQL details, password hashes, or secret values.
- Current endpoints use `200`/`201` for successful reads/writes, `204` for deletion, `401` for invalid credentials or missing/invalid task tokens, `404` for missing task IDs, `409` for duplicate registration email, and `422` for invalid request data.
- Plan generation may return `503` when `OPENAI_API_KEY` is not configured and `502` for provider failures. Invalid model output is not an HTTP error: it returns a `200` `manual_review` response with the raw text and validation error.
- Prevent cross-project IDOR by checking membership and role for the resolved resource, not by trusting identifiers supplied by the browser.
- Add rate limits to login, registration, and password-reset flows.

## Future security requirements

For future project-scoped endpoints, verify membership and roles for every resolved resource to prevent IDOR. Current task endpoints require authentication but do not scope tasks to users; they are for local development only and are not suitable for deployment.

