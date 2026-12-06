# TeamFlow Team Task Allocation

## Purpose and team responsibility

This plan organizes TeamFlow work into five workstreams for a five-person human team. Owners are intentionally unassigned so the team can choose people based on interest and availability. Replace `TBD — assign a human owner` with each member's name.

AI tools may help draft code, tests, and documentation, but they do not replace human ownership, review, product decisions, security judgment, test execution, or deployment approval. Each workstream owner is accountable for understanding and accepting their deliverables.

## Progress key

- **Done:** completed and verified for the stated scope.
- **In progress:** work has started; remaining work is listed.
- **Planned:** not started.
- **Blocked:** cannot proceed; record the reason and the person responsible for resolving it.

Update the status, evidence, next task, and blockers at each integration checkpoint. Do not mark work done based only on generated code; a human owner must review and verify it.

## Workstreams

### 1. Frontend Development

- **Human owner:** TBD — assign a human owner.
- **Progress:** In progress.
- **Responsibilities:**
  - Own React screens, components, client-side state, styling, accessibility, and responsive behavior.
  - Coordinate task/project shapes and API needs with Backend and Database owners before integration.
  - Keep client validation useful for users, while never treating it as authorization or trusted server validation.
- **Completed work:**
  - Implemented the current Kanban task board and local create/edit/delete/status flows.
  - Added responsive layout, task form validation, and shared task status/priority values.
  - Connected task loading and CRUD/status mutations to the FastAPI task API; verified persistence after a browser refresh.
- **Next tasks and deliverables:**
  - Add dashboard, project selection/management, workload, activity, and contribution views.
  - Replace static sidebar labels with accessible navigation when view structure is agreed.
  - Expand automated UI/API integration coverage.
  - Preserve the current workflows while adding dashboard and project views.
- **Owned paths:** `src/**`, frontend-only package/config changes, and frontend assets. Coordinate any API contract edits with Backend and Documentation.
- **Dependencies:** Product decisions for views; API contract and authentication/session decisions before adding multi-user functionality.
- **Acceptance evidence:** Human review, responsive/accessibility checks, frontend tests, lint, and production build.

### 2. Backend Development

- **Human owner:** TBD — assign a human owner.
- **Progress:** In progress.
- **Responsibilities:**
  - Own FastAPI routes, application services, request/response validation, and backend error handling.
  - Implement REST behavior from the agreed API contract.
  - Enforce authentication and authorization on the server in coordination with Cybersecurity.
  - Keep secrets in server-side configuration; never put credentials in the Vite frontend.
- **Tasks and deliverables:**
  - Establish the backend app and local development configuration.
  - Implement project/task endpoints and service logic.
  - Maintain registration/login/JWT behavior; add password recovery and revocation only after a security design review.
  - Add server-side membership/role checks for every protected project/task operation.
- **Completed work:**
  - Added FastAPI `GET`, `POST`, `PATCH`, and `DELETE /tasks` endpoints backed by SQLAlchemy and SQLite.
  - Added task request validation, local CORS, and backend setup/API documentation.
  - Added Argon2id registration/login and JWT authentication on all task endpoints.
  - Twenty-four Pytest API/auth tests pass for password storage, login, protected task methods, invalid data, and CORS.
- **Owned paths:** `backend/app/main.py`, `backend/app/schemas.py`, `backend/requirements.txt`, and backend configuration/docs. The Database owner owns `backend/app/database.py`, ORM model definitions, and migrations; coordinate interface changes before editing those paths.
- **Dependencies:** API contract agreed with Frontend and Documentation; schema/migration decisions from Database; security requirements and review from Cybersecurity.
- **Acceptance evidence:** OpenAPI output, API tests, authorization tests, reviewed error behavior, and a working local integration with the database.

### 3. Database Management

- **Human owner:** TBD — assign a human owner.
- **Progress:** In progress.
- **Responsibilities:**
  - Own PostgreSQL schema, data integrity, indexes, migrations, and local/test database setup.
  - Define relationships and deletion/retention behavior with Backend and Cybersecurity.
  - Ensure constraints support valid users, roles, projects, tasks, and activity records.
- **Tasks and deliverables:**
  - Review and finalize the proposed schema in `DATABASE_SCHEMA.md`.
  - Create initial migrations and test fixtures.
  - Define least-privilege database access and backup/restore expectations.
  - Test migrations against a disposable local database before integration.
- **Completed work:**
  - Added SQLite `users` and `tasks` tables; the user table stores only an Argon2id password hash.
- **Owned paths:** `backend/app/database.py`, `backend/app/models.py`, `backend/migrations/**`, and database-specific scripts/configuration. Backend must consume the agreed models and request schema; changes to model contracts require Database owner review.
- **Dependencies:** Agreed product relationships and API requirements; coordination with Backend; security review of access and retention decisions.
- **Acceptance evidence:** Clean database setup from documented instructions, migration up/down or rollback strategy, constraint tests, and verified test data isolation.

### 4. Cybersecurity

- **Human owner:** TBD — assign a human owner.
- **Progress:** In progress (basic authentication controls are implemented; authorization and production hardening remain).
- **Responsibilities:**
  - Own threat analysis, security requirements, abuse-case review, and security sign-off recommendations.
  - Review authentication, session, RBAC, IDOR, input-handling, CORS, CSRF, rate-limiting, logging, and secret-management designs.
  - Work with Backend and Database owners to make security controls server-side and testable.
  - Report residual risks honestly; do not describe the application as secure solely because a scan passes.
- **Completed work:**
  - Documented JWT/localStorage tradeoffs, shared-task residual risk, and server-side token verification.
  - Added tests for missing, garbage, and expired JWT rejection.
- **Tasks and deliverables:**
  - Review the basic authentication implementation and document residual risks.
  - Define authorization rules by role and resource.
  - Review secrets handling, security headers, CORS, rate limits, audit events, and database privilege.
  - Define security test cases with Testing; review findings and remediation.
- **Owned paths:** `SECURITY.md`, `THREAT_MODEL.md`, and security requirements. Backend source changes are implemented with the Backend owner; security test code is owned by Testing with Cybersecurity supplying cases and review.
- **Dependencies:** Product roles and data classification; Backend and Database designs; Testing collaboration for reproducible checks.
- **Acceptance evidence:** Reviewed threat model, documented decisions and residual risks, and human-reviewed test results for required security controls.

### 5. Testing, Integration and Documentation

- **Human owner:** TBD — assign a human owner.
- **Progress:** In progress.
- **Responsibilities:**
  - Own test strategy, test-runner/CI integration, cross-workstream integration checks, and project-level documentation quality.
  - Define what evidence is required before work is marked complete.
  - Keep setup instructions and documented behavior consistent with the actual application.
  - Coordinate security-specific tests with Cybersecurity; do not imply tests replace review.
- **Completed work:**
  - Initial audit and `PROJECT_STATUS.md` created.
  - `README.md`, `ARCHITECTURE.md`, `API_DOCUMENTATION.md`, `SECURITY_TESTS.md`, and `LEARNING_LOG.md` describe current state and planned work.
  - Frontend build/lint and local task interactions were verified; backend API tests pass. Frontend automated tests are still missing.
- **Tasks and deliverables:**
  - Add automated frontend tests and a reproducible backend test setup.
  - Add integration tests for the browser/API/database path and role boundaries.
  - Keep `PROJECT_STATUS.md`, `API_DOCUMENTATION.md`, `ARCHITECTURE.md`, and `LEARNING_LOG.md` current.
  - Coordinate local-only OWASP ZAP, Bandit, and dependency scanning after the relevant systems exist.
- **Owned paths:** `tests/**`, test/CI configuration, and project-level docs: `README.md`, `PROJECT_STATUS.md`, `ARCHITECTURE.md`, `API_DOCUMENTATION.md`, `SECURITY_TESTS.md`, and `LEARNING_LOG.md`. Other workstream owners provide technical content and review changes to their owned docs.
- **Dependencies:** Testable frontend/backend/database behavior; stable API and schema contracts; security test requirements from Cybersecurity.
- **Acceptance evidence:** Repeatable test commands, recorded actual results, reviewed integration checklist, and documentation checked against the running application.

## Dependencies and suggested implementation order

1. **Agree on product scope and ownership.** Assign human owners; confirm project roles, task statuses, project membership, and MVP boundaries. Testing records decisions.
2. **Finish frontend requirements and API contract.** Frontend describes required workflows; Backend and Documentation agree on request/response shapes; Cybersecurity reviews trust boundaries.
3. **Finalize data model.** Database owns schema and migrations; Backend verifies service requirements; Cybersecurity reviews privacy, authorization-relevant relationships, and retention.
4. **Build a vertical slice.** Backend and Database implement one project/task flow with server-side authorization; Testing adds API and database tests; Frontend integrates only against the agreed contract.
5. **Add remaining frontend and backend features.** Deliver dashboard, project, workload, and reporting flows with API support and automated tests.
6. **Harden security and add authorization.** Review the implemented localStorage/JWT tradeoffs; add project ownership/RBAC, rate limits, recovery, and a production token strategy; Testing verifies controls.
7. **Stabilize and prepare release.** Run full tests and local scans, resolve findings, verify setup/backup instructions, and obtain human review and release approval.

Do not begin parallel edits to the same owned paths without agreeing who has final responsibility for the change. API/schema contract changes require agreement from Frontend, Backend, Database, and Testing; security-sensitive changes also require Cybersecurity review.

## Integration checkpoints

| Checkpoint | Required participants | Exit criteria |
| --- | --- | --- |
| **I0 — Ownership and scope** | All five owners | Human owners assigned; MVP, roles, statuses, and progress tracking agreed. |
| **I1 — Contracts and threat review** | Frontend, Backend, Database, Cybersecurity, Testing | API and schema draft reviewed; trust boundaries and security requirements recorded; no unresolved contract conflicts. |
| **I2 — First vertical slice** | Frontend, Backend, Database, Testing | A registered user can log in, send a bearer token, and create/list tasks in the test database; missing/invalid-token rejection tests pass. |
| **I3 — Security gate** | Backend, Database, Cybersecurity, Testing | Basic authentication and residual risks reviewed; project ownership/role rules designed before shared multi-user use; security test results recorded. |
| **I4 — Feature integration** | All five owners | Dashboard/projects/workload/report views use agreed contracts; responsive and error/empty states verified; regression suite passes. |
| **I5 — Release readiness** | All five owners | Build, lint, automated tests, security checks, setup docs, backup plan, and human release approval are complete. |

## Progress tracking

At each checkpoint, update this table and the detailed workstream sections above. Record links to evidence or issue references when available.

| Workstream | Human owner | Status | Evidence / next action | Blocker |
| --- | --- | --- | --- | --- |
| Frontend Development | TBD | In progress | Task CRUD and login/register/logout flow implemented; verify browser flows and expand dashboard/project views. | Backend has no project APIs yet. |
| Backend Development | TBD | In progress | Task API protected with signed JWTs; registration/login and 24 backend tests in place. Next: project scoping and account lifecycle. | No project ownership, rate limiting, or recovery. |
| Database Management | TBD | In progress | SQLite users/tasks tables added; next: agree on migrations and multi-user schema. | No PostgreSQL setup or project/user relationships. |
| Cybersecurity | TBD | In progress | Argon2id/JWT checks tested; review localStorage exposure and anonymous task rejection. | No per-user authorization, rate limiting, or token revocation. |
| Testing, Integration and Documentation | TBD | In progress | Backend API tests and baseline build/lint/browser checks recorded; next: frontend tests and CI. | No frontend test suite or CI configuration. |

