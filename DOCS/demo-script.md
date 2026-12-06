# TeamFlow end-to-end demo

## Before the demo

1. Start the FastAPI backend from `backend/` with the required
   `TEAMFLOW_JWT_SECRET` configured.
2. Start the frontend from the repository root with `npm run dev`, then open the
   Vite URL in a browser.
3. Use a demo account and non-sensitive sample data. The backend stores data in
   its local SQLite database.
4. For the exact report totals below, use an empty local demo database/task
   board. Existing tasks are shared across accounts and will change the totals.

**Current limitation:** all logged-in users share one task pool. Tasks are not
separated by project or by role; Member/Lead/Teacher roles and project-based
permissions are not implemented.

## Walkthrough

### 1. Register

- **Click:** On the login screen, click **Create an account**. Enter a name, an
  email address, and a password of at least eight characters, then click
  **Create account**.
- **Expected:** The account is created and the app returns to the login screen
  with an account-created notice.
- **Demonstrates:** The frontend can register an account through the FastAPI
  backend.

### 2. Log in

- **Click:** Enter the new account's email and password, then click **Sign in**.
- **Expected:** The authenticated **My Tasks** board opens.
- **Demonstrates:** Login obtains a bearer token used for protected task
  requests.

### 3. Create sample tasks

- **Click:** On **My Tasks**, click **Create task**. Fill in the required task
  title and assignee; optionally set a description, deadline, and priority.
  Choose the status shown below, then click **Create task**. Repeat to create
  the sample set:

  | Title | Assignee | Initial status |
  | --- | --- | --- |
  | Prepare kickoff | Alex | To Do |
  | Review release notes | Alex | Done |
  | Archive old draft | Blair | To Do |
  | Update demo checklist | Blair | In Progress |

- **Expected:** Each task appears in the column matching its selected status.
- **Demonstrates:** Task creation is validated in the UI and persisted through
  the authenticated API.

### 4. Edit a task

- **Click:** On **Prepare kickoff**, click **Edit**. Change its description (or
  another field), then click **Save changes**.
- **Expected:** The task card shows the edited value.
- **Demonstrates:** Edits are saved to the backend and reflected on the board.

### 5. Delete a task

- **Click:** On **Archive old draft**, click **Delete**, then confirm the
  browser's confirmation dialog.
- **Expected:** The card disappears from the board.
- **Demonstrates:** Deletion requires confirmation and removes the task through
  the API.

### 6. Drag a task between columns

- **Click/drag:** Use the **Drag** button on **Prepare kickoff** and drop it in
  the **In Progress** column.
- **Expected:** The task moves to **In Progress**. Refresh the browser to
  confirm the status remains changed.
- **Demonstrates:** Drag-and-drop uses the existing authenticated status-update
  API path. The status select remains available as a fallback.

### 7. View Team Workload

- **Click:** In the sidebar, click **Team Workload**.
- **Expected:** The page shows relative assigned-task bars for Alex and Blair,
  based on the tasks remaining after deletion.
- **Demonstrates:** Workload is calculated from real tasks fetched from the
  backend; the API does not provide individual capacity values.

### 8. View Reports

- **Click:** In the sidebar, click **Reports**.
- **Expected:** Alex shows two total assigned tasks and one completed task;
  Blair shows one total assigned task and zero completed tasks. The page notes
  that it reports task counts, not contribution history.
- **Demonstrates:** Totals and tasks with status **Done** are read from the
  backend; this is a read-only summary because an `activity_log` table is not
  implemented.

### 9. Log out

- **Click:** Click **Log out** in the page header.
- **Expected:** The app returns to the login screen. Opening a protected page
  without a token redirects to login.
- **Demonstrates:** Logout clears the frontend's stored access token and ends
  the current UI session.
