# Security

## Current security posture

TeamFlow currently has a local React frontend and an unauthenticated FastAPI task API backed by SQLite. There are no user accounts, project boundaries, or server-side access controls. Anyone who can reach the API can list, create, update, and delete every task in its database. Keep it on a trusted local development machine; do not expose it to untrusted networks or store confidential team information.

### Controls currently present

- User-provided strings are rendered using standard React text interpolation, not raw HTML.
- The task form has browser-level required fields, length limits, and trimming for title and assignee.
- The API validates task field lengths, statuses, and priorities using Pydantic models.
- SQLAlchemy ORM operations are used instead of building SQL from request strings.
- SQLite check constraints limit task status and priority values.
- CORS is restricted to localhost and 127.0.0.1 origins, on any port, without credentialed requests.

These controls do not establish user identity or authorization. CORS is a browser policy, not an access-control boundary; non-browser clients can call the local API directly. Browser-side validation can be bypassed.

## Security requirements for upcoming work

- **Authentication:** use a reviewed modern password-hashing library (Argon2id preferred when supported), generic authentication errors, rate limits, secure reset flows, and careful session lifecycle handling.
- **Sessions and CSRF:** choose cookie/session architecture before coding login. If cookies authenticate state-changing requests, use appropriate `HttpOnly`, `Secure`, and `SameSite` settings and implement CSRF defenses compatible with the chosen architecture. Do not store sensitive long-lived tokens in local storage.
- **Authorization:** verify project membership and role in FastAPI for every object access and mutation. Do not rely on hidden buttons or client-provided user IDs.
- **Input and database:** keep server validation, use parameterized ORM/database operations, add reviewed migrations and PostgreSQL constraints later, and safely render user text.
- **API/browser:** review CORS before deployment; configure safe errors, security headers, sensitive-route rate limits, and HTTPS in deployment.
- **Secrets:** load database and session secrets from environment/secret management on the server. Never include them in frontend code or public Vite variables.
- **Logging:** record relevant authentication and authorization events without passwords, session identifiers, tokens, or unnecessary personal data.
- **Operations:** review migrations, use least-privilege database access, maintain protected backups, and scan dependencies.

## Reporting and scope

Security checks must use local test instances and test accounts. Do not test external systems without explicit authorization. Passing a build or the current task CRUD smoke checks is not proof that the application is secure. See [THREAT_MODEL.md](./THREAT_MODEL.md) and [SECURITY_TESTS.md](./SECURITY_TESTS.md).

