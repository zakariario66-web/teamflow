# Security Testing

## Results to date

The frontend phase was checked locally. No backend security tests have been run because no backend or authentication exists.

| Check | Expected result | Actual result |
| --- | --- | --- |
| `npm run build` | Vite compiles the frontend | Passed after the task-board changes. |
| `npm run lint` | Oxlint reports no lint errors | Passed after the task-board changes. |
| Local browser task flow | Create, edit, delete, and status movement update the visible board | Manually verified in the local Vite application. |
| Automated security tests | Validate authentication, authorization, injection, and related server controls | Not run; these controls and a backend are not implemented. |
| OWASP ZAP / Bandit / dependency scan | Run against local application/code and review findings | Not run. |

No claim of application security is made from the checks above.

## Planned test coverage

When the backend is introduced, add isolated tests using Pytest and FastAPI `TestClient`, with test-only accounts and a disposable test database:

- Authentication: password hashing, login failure handling, logout, reset flow, session expiry, and rate limits.
- Authorization: anonymous access, member/admin/owner permissions, cross-project access, and attempts to access another user's task by changing identifiers.
- Input and persistence: invalid fields and lengths, SQL-injection-shaped input treated as data, and database constraint behavior.
- XSS: user-controlled text remains inert when returned by the API and rendered in the browser.
- CSRF: state-changing cookie-authenticated requests are rejected without the required CSRF protection.
- Information exposure: responses and errors do not reveal hashes, secrets, stack traces, or inaccessible project data.
- Rate limiting: repeated sensitive requests are limited and cannot evade limits by trivial request variations.

Use Bandit for Python static analysis, dependency vulnerability scanning for both ecosystems, and OWASP ZAP only against an explicitly authorized local test deployment. Review all findings; tools do not replace manual access-control testing.

