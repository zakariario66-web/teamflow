# Database Schema

## Current SQLite slice

The current backend implements SQLAlchemy `users` and `tasks` tables in SQLite. The default local database file is `backend/teamflow.db` when Uvicorn is launched from `backend/`. Set `TEAMFLOW_DATABASE_URL` to override the SQLite file path.

Implemented `users` columns:

- `id` — integer primary key.
- `name` — required, up to 80 characters.
- `email` — required, normalized to lowercase, unique, up to 254 characters.
- `password_hash` — required Argon2id hash; plaintext passwords are never stored or returned.

Implemented `tasks` columns:

- `id` — integer primary key.
- `title` — required, up to 120 characters.
- `description` — required text, defaults to an empty string.
- `assigned_to` — required, up to 80 characters; exposed as `assignedTo` in API JSON.
- `status` — required and constrained to `To Do`, `In Progress`, or `Done`.
- `priority` — required and constrained to `Low`, `Medium`, or `High`.
- `due_date` — nullable date; exposed as `dueDate` in API JSON.
- `created_at`, `updated_at` — UTC timestamps managed by SQLAlchemy.

Tables are created on application startup with SQLAlchemy metadata. Formal migrations are not set up yet. The task table remains standalone: it has no `project_id`, owner foreign key, or assignee foreign key. Authentication identifies a caller, but tasks are not yet isolated by user.

SQLite is for local development only. PostgreSQL remains the planned persistent database for the later multi-user architecture.

AI-generated plans are currently transient API responses. The `/projects/{project_id}/generate-plan` route does not create project/task records or change this schema; the path ID is not a foreign key and is not checked against a projects table.

## Planned entities

The following entities describe a future relational model and have **not** been implemented. Add them only after the backend/API design is reviewed.

### `users`

- Extend the implemented table with reviewed account lifecycle fields such as `created_at` and `updated_at`.
- Decide whether to retain integer IDs or migrate to UUIDs before production.

### `projects`

- `id` — primary key.
- `name` — required, length-limited.
- `description` — optional, length-limited.
- `owner_id` — foreign key to `users.id`.
- `created_at`, `updated_at`.

### `project_members`

- `project_id` — foreign key to `projects.id`.
- `user_id` — foreign key to `users.id`.
- `role` — constrained to `Owner`, `Admin`, or `Member`.
- `joined_at`.
- Composite primary key: (`project_id`, `user_id`).

### `tasks`

- `id` — primary key.
- `project_id` — foreign key to `projects.id`.
- `assignee_id` — nullable foreign key to `users.id`.
- `created_by_id` — foreign key to `users.id`.
- `title` — required, length-limited.
- `description` — optional, length-limited.
- `status` — constrained to `To Do`, `In Progress`, or `Done`.
- `priority` — constrained to `Low`, `Medium`, or `High`.
- `due_date` — nullable date.
- `created_at`, `updated_at`, `completed_at`.

### `task_comments`

- `id` — primary key.
- `task_id` — foreign key to `tasks.id`.
- `author_id` — foreign key to `users.id`.
- `body` — required and length-limited.
- `created_at`, `updated_at`.

### `activity_logs`

- `id` — primary key.
- `project_id` — foreign key to `projects.id`.
- `actor_id` — nullable foreign key to `users.id` for system events.
- `entity_type`, `entity_id`, and `action` — constrained values identifying the event.
- `metadata` — optional structured, non-secret event details.
- `created_at`.

## Relationship summary

- A user can join many projects; `project_members` models this many-to-many relationship and stores the role.
- A project has many tasks and activity records.
- A task belongs to one project and can have one current assignee.
- A task has many comments.
- Deletion behavior and retention rules must be decided before writing migrations. Avoid cascading deletion of audit records without an explicit retention decision.

## Integrity and security requirements

- Add database constraints for unique normalized emails, valid roles/statuses/priorities, required values, and sensible field lengths.
- Index foreign keys and common list filters such as (`project_id`, `status`) and (`assignee_id`, `status`).
- Use ORM-safe operations or parameterized SQL; never concatenate user input into SQL.
- Run the application with a least-privilege database account. Keep credentials outside source control.
- Enforce project membership and role checks in the API; foreign keys alone do not provide authorization.
- Design reversible, reviewed migrations and backups before production data exists.

