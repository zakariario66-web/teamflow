# Backend class diagram

This diagram distinguishes the SQLAlchemy tables currently implemented in
`backend/app/models.py` from the proposed relational design in
`DATABASE_SCHEMA.md`.

Only `users` and `tasks` are implemented. In the current schema, planned
`members` are represented by the `project_members` join table, and the proposed
`activity_log` is named `activity_logs`. The `alerts` table is mentioned in the
requested roadmap but has no definition in `DATABASE_SCHEMA.md`, so its shape
and relationships remain unspecified.

```mermaid
classDiagram
  direction LR

  class User {
    <<implemented table: users>>
    +int id
    +str name
    +str email
    +str password_hash
  }

  class Task {
    <<implemented table: tasks>>
    +int id
    +str title
    +str description
    +str assigned_to
    +str status
    +str priority
    +date due_date
    +datetime created_at
    +datetime updated_at
  }

  class Project {
    <<planned table: projects>>
    +int id
    +str name
    +str description
    +int owner_id
    +datetime created_at
    +datetime updated_at
  }

  class ProjectMember {
    <<planned table: project_members>>
    +int project_id
    +int user_id
    +str role
    +datetime joined_at
  }

  class PlannedTask {
    <<planned future shape of tasks table>>
    +int id
    +int project_id
    +int assignee_id
    +int created_by_id
    +str title
    +str description
    +str status
    +str priority
    +date due_date
    +datetime created_at
    +datetime updated_at
    +datetime completed_at
  }

  class TaskComment {
    <<planned table: task_comments>>
    +int id
    +int task_id
    +int author_id
    +str body
    +datetime created_at
    +datetime updated_at
  }

  class ActivityLog {
    <<planned table: activity_logs>>
    +int id
    +int project_id
    +int actor_id
    +str entity_type
    +int entity_id
    +str action
    +json metadata
    +datetime created_at
  }

  class Alert {
    <<planned table: alerts, schema unspecified>>
  }

  Project "1" --> "0..*" ProjectMember : includes
  User "1" --> "0..*" ProjectMember : joins
  User "1" --> "0..*" Project : owns
  Project "1" --> "0..*" PlannedTask : contains
  User "0..1" --> "0..*" PlannedTask : assigned to
  User "1" --> "0..*" PlannedTask : creates
  PlannedTask "1" --> "0..*" TaskComment : has
  User "1" --> "0..*" TaskComment : authors
  Project "1" --> "0..*" ActivityLog : records
  User "0..1" --> "0..*" ActivityLog : acts in
```

The current `Task` table is standalone: it has no project, owner, or assignee
foreign key, and there is no persisted relationship from `User` to `Task`.
`PlannedTask` shows the future project-aware task shape, not a second
implemented table. In the proposed schema, `Project.description`,
`PlannedTask.assignee_id`, `PlannedTask.due_date`, `ActivityLog.actor_id`, and
`ActivityLog.metadata` are optional; `project_members` uses a composite
(`project_id`, `user_id`) primary key.
