# TeamFlow Threat Model

## Scope and trust boundaries

The current scope includes a React browser application that loads and manages tasks through a local FastAPI task API backed by SQLite. Registration/login issues signed bearer tokens, and every task route requires a valid token. Authenticated users still share one global task collection because project ownership and membership are not implemented.

The planned system will add per-project authorization and eventually a FastAPI-to-PostgreSQL boundary. The browser must be treated as untrusted; only the backend can make access-control decisions.

## Assets

- Project names, descriptions, task details, assignments, deadlines, and activity history.
- User identity, password hashes, and session credentials.
- Project membership and role assignments.
- Database credentials, session secrets, and operational logs.

## Actors and assumptions

- A student user who can access one or more projects.
- A project owner or administrator who can manage membership and project settings.
- An unauthenticated visitor or a user who is not a member of a requested project.
- A malicious or compromised user who can modify browser requests and local state.

Assume all client input and client-side identity/role claims can be changed by the requester.

## Principal risks and planned defenses

| Risk | Planned defense |
| --- | --- |
| A user reads or changes another project's tasks by changing an identifier (IDOR) | Server-side membership and role checks on every object request; tests with users in separate projects. |
| An attacker obtains a browser token through XSS or local profile access | Keep user content rendered as text; current localStorage storage is a documented development risk. Reevaluate secure HttpOnly cookie/token design before production. |
| An untrusted task/comment string executes as markup | Server validation and safe text rendering; do not use raw HTML rendering; browser tests for inert content. |
| Malformed input causes unsafe database behavior | Strict request schemas, field limits, parameterized ORM operations, and database constraints. |
| Account takeover through weak password/session handling | Modern password hashing, rate limits, generic errors, secure session design, expiry, logout, and reset-flow testing. |
| Cross-site request forgery against cookie-authenticated mutations | Appropriate SameSite cookie settings plus explicit CSRF protection for state-changing requests. |
| Secret exposure through source, frontend bundles, errors, or logs | Server-only secret configuration, safe error responses, log redaction, and repository/dependency scans. |
| Abuse of login/reset endpoints | Per-account and per-source rate controls, monitoring, and tests for the enforcement behavior. |
| Sensitive brief content is disclosed to the LLM provider | Send only the brief to OpenAI, keep the API key server-side, warn callers not to include sensitive data, and review provider data-handling terms. |
| Malformed or adversarial model output is trusted as a plan | Treat responses as untrusted input; parse and validate task schemas and dependency graphs; return invalid output for human review and do not persist or execute it. |
| Authenticated callers abuse generation or manipulate workload recommendations | Keep the service local, restrict the provider key, add rate/cost limits before exposure, and treat caller-supplied rosters and scores as untrusted suggestions. |

## Current residual risk

The API has authentication but no task ownership, project membership, or roles: any authenticated user can access all tasks and invoke plan generation for any numeric project ID. The plan route has no rate limit, and the caller-provided roster is not trusted. LocalStorage tokens can be stolen by an XSS vulnerability, tokens are not revocable before expiry, and login/register rate limiting and recovery flows are absent. CORS does not protect against direct clients. Keep the API bound to loopback and use non-sensitive data.

