import { useDraggable } from '@dnd-kit/core';
import { TASK_STATUSES } from '../constants/taskOptions';

function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
  } = useDraggable({
    id: `task-${task.id}`,
    data: { taskId: task.id },
  });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <article
      ref={setNodeRef}
      className={`task-card${isDragging ? ' is-dragging' : ''}`}
      style={style}
    >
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
        <button
          ref={setActivatorNodeRef}
          type="button"
          className="secondary-button"
          aria-label={`Drag ${task.title}`}
          {...attributes}
          {...listeners}
        >
          Drag
        </button>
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
