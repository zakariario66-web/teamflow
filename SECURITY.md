# Security

## Current security posture

TeamFlow now has registration/login and bearer-token checks on the FastAPI task API, backed by SQLite. Passwords are hashed with Argon2id and JWTs are signed with a server-side environment secret, expire after 60 minutes, and are validated for signature, fixed algorithm, issuer, expiration, and an existing user. This provides authentication, not per-user authorization: every authenticated user can access every task. Keep the service on a trusted local development machine; do not expose it to untrusted networks or store confidential team information.

### Controls currently present

- User-provided strings are rendered using standard React text interpolation, not raw HTML.
- The task form has browser-level required fields, length limits, and trimming for title and assignee.
- The API validates task field lengths, statuses, and priorities using Pydantic models.
- SQLAlchemy ORM operations are used instead of building SQL from request strings.
- SQLite check constraints limit task status and priority values.
- CORS is restricted to localhost and 127.0.0.1 origins, on any port, without credentialed requests.
- Passwords are stored as Argon2id hashes; registration/login never returns the password or hash.
- Every task route requires a bearer token. Missing, invalid, expired, wrong-issuer, or deleted-user tokens are rejected with `401`.
- The JWT secret is configured only in the backend process as `TEAMFLOW_JWT_SECRET`, and the service fails startup if it is missing or too short.

These controls do not establish project ownership or per-user authorization. CORS is a browser policy, not an access-control boundary; non-browser clients can call the local API directly but still need a valid token.

## AI-assisted planning boundary

The authenticated plan-generation route sends the user-provided brief to OpenAI using the backend-only `OPENAI_API_KEY`. Do not include passwords, tokens, private personal data, or confidential project information in the brief unless the team has reviewed the provider's data handling terms. The roster supplied in the request is used only by the backend's deterministic assignment function and is not included in the provider request.

The model response is untrusted input. The backend parses it as JSON, validates it with Pydantic, and checks dependency references and cycles before returning proposed tasks. Invalid model output is returned as `manual_review` with the original text; it is not persisted, executed, or converted into tasks automatically. Human review is still required because valid schema does not mean estimates or task content are accurate.

The current endpoint does not confirm that `project_id` exists or that the caller belongs to it; it is only a response reference because projects and memberships are not implemented. Any authenticated user can call it, and there is no rate limit, so an exposed server could incur provider costs. Keep this development service local, use a restricted provider key, and do not treat the supplied member roster as trusted data for real allocation decisions.

## Remaining security requirements

- **Authentication lifecycle:** add rate limits, email verification, password reset/recovery, and account lifecycle controls. Login failures use a generic message, but rate limiting is not implemented.
- **Token storage:** the frontend stores the JWT in `localStorage` under `teamflow_access_token`. This is a deliberate learning-stage tradeoff and exposes tokens to any future XSS bug. For a production architecture, evaluate short-lived access tokens with a secure `HttpOnly`, `Secure`, `SameSite` cookie strategy, including CSRF protection for state-changing requests.
- **Token revocation:** logout removes the browser's copy only. A copied JWT remains usable until its 60-minute expiry; there is no revocation list or refresh endpoint.
- **Authorization:** verify project membership and role in FastAPI for every object access and mutation. Do not rely on hidden buttons or client-provided user IDs.
- **Input and database:** keep server validation, use parameterized ORM/database operations, add reviewed migrations and PostgreSQL constraints later, and safely render user text.
- **API/browser:** review CORS before deployment; configure safe errors, security headers, sensitive-route rate limits, and HTTPS in deployment.
- **AI provider:** review what data may be sent externally, restrict and rotate the provider key, add rate limiting/cost controls, and keep human approval before plans become persistent tasks.
- **Secrets:** load database and session secrets from environment/secret management on the server. Never include them in frontend code or public Vite variables.
- **Logging:** record relevant authentication and authorization events without passwords, session identifiers, tokens, or unnecessary personal data.
- **Operations:** review migrations, use least-privilege database access, maintain protected backups, and scan dependencies.

## Reporting and scope

Security checks must use local test instances and test accounts. Do not test external systems without explicit authorization. Passing authentication tests or a build is not proof that the application is secure. See [THREAT_MODEL.md](./THREAT_MODEL.md) and [SECURITY_TESTS.md](./SECURITY_TESTS.md).

