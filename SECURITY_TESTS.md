# Security Testing

## Results to date

Local checks have exercised registration, login, JWT verification, and the task API. Project authorization and broader security tests are still outstanding.

| Check | Expected result | Actual result |
| --- | --- | --- |
| `npm run build` | Vite compiles the authenticated frontend | Passed after adding auth routes. |
| `npm run lint` | Oxlint reports no lint errors | Passed after adding auth routes. |
| Local browser auth flow | Register, login, logout; anonymous and garbage-token visits redirect to login | Manually verified with a temporary local account and database; database removed. |
| Browser task API flow | With a login token, create, update status, refresh, and delete a task | Manually verified; GET/POST/PATCH/DELETE succeeded and the temporary database was removed. |
| Temporary SQLite API smoke check | List/create/update/delete; invalid enum and null fields rejected; unknown IDs return 404 | Passed using a temporary database; the created test task and database file were removed. |
| CORS preflight | Localhost origins on alternate ports are allowed; unrelated origins receive no allow-origin permission | Passed for `http://localhost:5174`; an unrelated origin was denied. |
| `python -m pytest -q` in `backend/` | Exercise password hashing, register/login, protected task CRUD, token failures, password-error redaction, field validation, and CORS | 42 passed after adding AI planning tests. |
| Plan assignment unit tests | Check the exact weighted score, reject non-normalized inputs, greedily update workload, and leave work unassigned when capacity is insufficient | Passed as part of the 42-test backend suite. |
| Plan endpoint tests with mocked provider | Check authentication, valid structured plans, malformed JSON/schema/dependency fallback, missing key, and provider error handling without live LLM requests | Passed as part of the 42-test backend suite. |
| Browser-to-API persistence | Create a task in the UI, refresh, confirm it is reloaded from SQLite, and exercise edits/deletion | Manually verified with a temporary SQLite database; the temporary task and database were removed. |
| Project authorization tests | Verify role enforcement, task ownership, and cross-project isolation | Not run; project membership and roles are out of scope for this phase. |
| OWASP ZAP / Bandit / dependency scan | Run against local application/code and review findings | Not run. |

No claim of application security is made from the checks above.

## Planned test coverage

Current backend tests use Pytest and FastAPI `TestClient` with a disposable database. They cover:

- Password hashing and safe registration response.
- Invalid password validation does not echo the submitted password.
- Registration and correct/incorrect login.
- Missing, garbage, and expired JWT rejection on all task methods.
- Missing/invalid token rejection takes precedence over malformed protected-task payloads.
- Existing task validation, CRUD, and CORS behavior.
- Plan scoring formula, normalized-input validation, greedy assignment/load accounting, and insufficient-capacity behavior.
- Mocked plan-generation endpoint behavior for valid output, malformed/schema-invalid output, bad dependencies, missing provider configuration, provider errors, and unauthenticated access.

The plan endpoint tests mock the provider or omit the key; no live OpenAI request is made by the test suite. These checks do not test provider availability, billing controls, project membership (not implemented), or the accuracy of generated plans.

Future testing should cover project roles and isolation, SQL-injection-shaped inputs, XSS rendering, safe error/log content, rate limits, password recovery, and token revocation. If the design moves to cookie authentication, add CSRF tests.

Use Bandit for Python static analysis, dependency vulnerability scanning for both ecosystems, and OWASP ZAP only against an explicitly authorized local test deployment. Review all findings; tools do not replace manual access-control testing.

