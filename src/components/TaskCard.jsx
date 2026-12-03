import { TASK_STATUSES } from '../constants/taskOptions';

function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  return (
    <article className="task-card">
      <div className="task-card-heading">
        <h3>{task.title}</h3>
        <span className={`priority-badge priority-${task.priority.toLowerCase()}`}>
          {task.priority}
        </span>
      </div>
      {task.description && <p className="task-description">{task.description}</p>}
      <p>Assigned to: {task.assignedTo}</p>
      <p>
        Deadline:{' '}
        {task.dueDate
          ? <time dateTime={task.dueDate}>{task.dueDate}</time>
          : 'Not set'}
      </p>
      <label className="status-control">
        Move task
        <select
          aria-label={`Move ${task.title} to`}
          value={task.status}
          onChange={(event) => onStatusChange(task.id, event.target.value)}
        >
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      </label>
      <div className="task-actions">
        <button type="button" className="secondary-button" onClick={() => onEdit(task)}>
          Edit
        </button>
        <button type="button" className="danger-button" onClick={() => onDelete(task)}>
          Delete
        </button>
      </div>
    </article>
  );
}

export default TaskCard;
