# TeamFlow Threat Model

## Scope and trust boundaries

The current scope includes a React browser application with mock task data and a local FastAPI task API backed by SQLite. The frontend is not connected to the API yet. The API has no authentication or authorization, so every caller who can reach it has the same full task access.

The planned system will add authenticated browser-to-FastAPI requests and eventually a FastAPI-to-PostgreSQL boundary. The browser must be treated as untrusted; only the backend can make access-control decisions.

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
| An untrusted task/comment string executes as markup | Server validation and safe text rendering; do not use raw HTML rendering; browser tests for inert content. |
| Malformed input causes unsafe database behavior | Strict request schemas, field limits, parameterized ORM operations, and database constraints. |
| Account takeover through weak password/session handling | Modern password hashing, rate limits, generic errors, secure session design, expiry, logout, and reset-flow testing. |
| Cross-site request forgery against cookie-authenticated mutations | Appropriate SameSite cookie settings plus explicit CSRF protection for state-changing requests. |
| Secret exposure through source, frontend bundles, errors, or logs | Server-only secret configuration, safe error responses, log redaction, and repository/dependency scans. |
| Abuse of login/reset endpoints | Per-account and per-source rate controls, monitoring, and tests for the enforcement behavior. |

## Current residual risk

The API currently stores tasks persistently in a local SQLite file but has no authentication or authorization. CORS restrictions do not stop direct non-browser clients and do not provide access control. Keep the API bound to loopback for local learning and use non-sensitive data. Project scoping, identities, and the defenses in the table remain planned requirements.

