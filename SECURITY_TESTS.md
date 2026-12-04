# Security Testing

## Results to date

Local checks have exercised the task-only backend. No authentication, authorization, or broader backend security tests have been run; those controls do not exist yet.

| Check | Expected result | Actual result |
| --- | --- | --- |
| `npm run build` | Vite compiles the frontend | Passed after the task-board changes. |
| `npm run lint` | Oxlint reports no lint errors | Passed after the task-board changes. |
| Local browser task flow | Create, edit, delete, and status movement update the visible board | Manually verified in the local Vite application. |
| Temporary SQLite API smoke check | List/create/update/delete; invalid enum and null fields rejected; unknown IDs return 404 | Passed using a temporary database; the created test task and database file were removed. |
| CORS preflight | Localhost origins on alternate ports are allowed; unrelated origins receive no allow-origin permission | Passed for `http://localhost:5174`; an unrelated origin was denied. |
| `python -m pytest -q` in `backend/` | Exercise API CRUD, field validation, due-date normalization, missing IDs, and CORS | 7 passed. |
| Browser-to-API persistence | Create a task in the UI, refresh, confirm it is reloaded from SQLite, and exercise edits/deletion | Manually verified with a temporary SQLite database; the temporary task and database were removed. |
| Authentication/authorization security tests | Verify authentication, role enforcement, and cross-project isolation | Not run; there are no accounts, projects, or access-control checks yet. |
| OWASP ZAP / Bandit / dependency scan | Run against local application/code and review findings | Not run. |

No claim of application security is made from the checks above.

## Planned test coverage

Add automated tests using Pytest and FastAPI `TestClient`, with a disposable test database. Keep the existing unauthenticated CRUD checks separate from future authorization assertions:

- Authentication: password hashing, login failure handling, logout, reset flow, session expiry, and rate limits.
- Authorization: anonymous access, member/admin/owner permissions, cross-project access, and attempts to access another user's task by changing identifiers.
- Input and persistence: invalid fields and lengths, SQL-injection-shaped input treated as data, and database constraint behavior.
- XSS: user-controlled text remains inert when returned by the API and rendered in the browser.
- CSRF: state-changing cookie-authenticated requests are rejected without the required CSRF protection.
- Information exposure: responses and errors do not reveal hashes, secrets, stack traces, or inaccessible project data.
- Rate limiting: repeated sensitive requests are limited and cannot evade limits by trivial request variations.

Use Bandit for Python static analysis, dependency vulnerability scanning for both ecosystems, and OWASP ZAP only against an explicitly authorized local test deployment. Review all findings; tools do not replace manual access-control testing.

