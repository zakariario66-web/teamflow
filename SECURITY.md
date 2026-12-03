# Security

## Current security posture

TeamFlow is currently a local client-side demo. It has no user accounts, API, database, private data, or server-side access control. It must not be used to store confidential team information or presented as a secure multi-user application.

### Controls currently present

- User-provided strings are rendered using standard React text interpolation, not raw HTML.
- The task form has browser-level required fields, length limits, and trimming for title and assignee.
- Task content is represented as local state and is not sent to an external service.

These are usability and rendering safeguards, not a complete security boundary. Browser-side validation can be bypassed and cannot establish authorization.

## Security requirements for upcoming work

- **Authentication:** use a reviewed modern password-hashing library (Argon2id preferred when supported), generic authentication errors, rate limits, secure reset flows, and careful session lifecycle handling.
- **Sessions and CSRF:** choose cookie/session architecture before coding login. If cookies authenticate state-changing requests, use appropriate `HttpOnly`, `Secure`, and `SameSite` settings and implement CSRF defenses compatible with the chosen architecture. Do not store sensitive long-lived tokens in local storage.
- **Authorization:** verify project membership and role in FastAPI for every object access and mutation. Do not rely on hidden buttons or client-provided user IDs.
- **Input and database:** validate every request on the server, use parameterized ORM/database operations, constrain data in PostgreSQL, and safely render user text.
- **API/browser:** configure exact allowed CORS origins, safe errors, security headers, sensitive-route rate limits, and HTTPS in deployment.
- **Secrets:** load database and session secrets from environment/secret management on the server. Never include them in frontend code or public Vite variables.
- **Logging:** record relevant authentication and authorization events without passwords, session identifiers, tokens, or unnecessary personal data.
- **Operations:** review migrations, use least-privilege database access, maintain protected backups, and scan dependencies.

## Reporting and scope

Security checks must use local test instances and test accounts. Do not test external systems without explicit authorization. Passing a build or a limited test suite is not proof that the application is secure. See [THREAT_MODEL.md](./THREAT_MODEL.md) and [SECURITY_TESTS.md](./SECURITY_TESTS.md).

