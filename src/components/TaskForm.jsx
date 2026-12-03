import { useState } from 'react';
import { TASK_PRIORITIES, TASK_STATUSES } from '../constants/taskOptions';

function TaskForm({ task, onSave, onCancel }) {
  const [form, setForm] = useState({
    title: task?.title ?? '',
    description: task?.description ?? '',
    assignedTo: task?.assignedTo ?? '',
    status: task?.status ?? TASK_STATUSES[0],
    priority: task?.priority ?? 'Medium',
    dueDate: task?.dueDate ?? '',
  });
  const [error, setError] = useState('');

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();

    const cleanedForm = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      assignedTo: form.assignedTo.trim(),
    };

    if (!cleanedForm.title || !cleanedForm.assignedTo) {
      setError('Enter a task title and an assignee.');
      return;
    }

    onSave(cleanedForm);
  }

  return (
    <section className="task-form-panel" aria-labelledby="task-form-title">
      <h2 id="task-form-title">{task ? 'Edit task' : 'Create task'}</h2>
      <form className="task-form" onSubmit={handleSubmit}>
        <label>
          Task title
          <input
            autoFocus
            name="title"
            value={form.title}
            onChange={updateField}
            maxLength={120}
            required
          />
        </label>

        <label>
          Description
          <textarea
            name="description"
            value={form.description}
            onChange={updateField}
            rows={3}
            maxLength={1000}
          />
        </label>

        <label>
          Assigned to
          <input
            name="assignedTo"
            value={form.assignedTo}
            onChange={updateField}
            maxLength={80}
            required
          />
        </label>

        <div className="task-form-row">
          <label>
            Status
            <select name="status" value={form.status} onChange={updateField}>
              {TASK_STATUSES.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>

          <label>
            Priority
            <select name="priority" value={form.priority} onChange={updateField}>
              {TASK_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>{priority}</option>
              ))}
            </select>
          </label>
        </div>

        <label>
          Deadline
          <input
            type="date"
            name="dueDate"
            value={form.dueDate}
            onChange={updateField}
          />
        </label>

        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="form-actions">
          <button type="submit" className="primary-button">
            {task ? 'Save changes' : 'Create task'}
          </button>
          <button type="button" className="secondary-button" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}

export default TaskForm;
