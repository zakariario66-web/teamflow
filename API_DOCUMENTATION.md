# API Documentation

## Current status

No HTTP API or backend exists in the project yet. These endpoints are a proposed contract to review during the FastAPI phase; they are not currently callable.

## Proposed resources

All routes will be versioned under `/api/v1`. JSON requests and responses will use UTF-8. Authentication and authorization will be enforced server-side for every protected route.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/projects` | List projects available to the authenticated user. |
| `POST` | `/projects` | Create a project and its owner membership. |
| `GET` | `/projects/{project_id}` | Get project details after membership check. |
| `PATCH` | `/projects/{project_id}` | Update permitted project fields. |
| `GET` | `/projects/{project_id}/tasks` | List tasks within an authorized project. |
| `POST` | `/projects/{project_id}/tasks` | Create a task after validating project and assignee membership. |
| `PATCH` | `/tasks/{task_id}` | Update permitted task fields after project authorization. |
| `DELETE` | `/tasks/{task_id}` | Delete a task after role authorization. |
| `GET` | `/projects/{project_id}/activity` | List authorized project activity. |

Authentication routes (registration, login, logout, and password reset) require a reviewed session design before implementation. This document does not prescribe token or cookie handling as if it were already implemented.

## Request and error conventions

- Validate shape, type, length, enum values, and relationships on the server.
- Return safe, consistent error objects without stack traces, SQL details, password hashes, or secret values.
- Use standard status codes: `200`/`201` for success, `204` for successful deletion, `400` for invalid input, `401` for missing/invalid authentication, `403` for insufficient permission, `404` when a resource is not available to the caller, and `409` for conflicts.
- Prevent cross-project IDOR by checking membership and role for the resolved resource, not by trusting identifiers supplied by the browser.
- Add rate limits to login, registration, and password-reset flows.

## Example task representation

```json
{
  "id": "server-generated-id",
  "projectId": "server-generated-project-id",
  "title": "Design dashboard",
  "description": "",
  "assignedTo": {
    "id": "server-generated-user-id",
    "displayName": "Member 5"
  },
  "status": "To Do",
  "priority": "Medium",
  "dueDate": null,
  "createdAt": "server-generated-timestamp"
}
```

The current frontend uses local numeric IDs and display-name strings; the API contract will require a migration of that shape when persistence is introduced.

