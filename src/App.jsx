import { useRef, useState } from 'react';
import './App.css';
import NavItem from './components/NavItem';
import TaskForm from './components/TaskForm';
import TaskCard from './components/TaskCard';
import { TASK_STATUSES } from './constants/taskOptions';

const INITIAL_TASKS = [
  {
    id: 1,
    title: 'Build login page',
    description: '',
    assignedTo: 'Member 4',
    status: 'To Do',
    priority: 'High',
    dueDate: '',
  },
  {
    id: 2,
    title: 'Create database',
    description: '',
    assignedTo: 'Member 1',
    status: 'In Progress',
    priority: 'Medium',
    dueDate: '',
  },
  {
    id: 3,
    title: 'Design dashboard',
    description: '',
    assignedTo: 'Member 5',
    status: 'Done',
    priority: 'Low',
    dueDate: '',
  },
  {
    id: 4,
    title: 'Test authentication',
    description: '',
    assignedTo: 'Member 2',
    status: 'To Do',
    priority: 'Medium',
    dueDate: '',
  },
];

function App() {
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [editingTask, setEditingTask] = useState(null);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const nextTaskId = useRef(INITIAL_TASKS.length + 1);

  function saveTask(taskData) {
    if (editingTask) {
      setTasks((currentTasks) => currentTasks.map((task) => (
        task.id === editingTask.id ? { ...task, ...taskData } : task
      )));
    } else {
      setTasks((currentTasks) => [
        ...currentTasks,
        { ...taskData, id: nextTaskId.current++ },
      ]);
    }

    setEditingTask(null);
    setIsCreatingTask(false);
  }

  function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) {
      return;
    }

    setTasks((currentTasks) => currentTasks.filter((item) => item.id !== task.id));
  }

  function updateTaskStatus(taskId, status) {
    setTasks((currentTasks) => currentTasks.map((task) => (
      task.id === taskId ? { ...task, status } : task
    )));
  }

  function closeTaskForm() {
    setEditingTask(null);
    setIsCreatingTask(false);
  }

  return (
    <div className="app">

      <aside className="sidebar">
        <h2>TeamFlow</h2>
        <nav>
          <NavItem label="Dashboard" active={false} />
          <NavItem label="My Tasks" active={true} />
          <NavItem label="Team Workload" active={false} />
          <NavItem label="Reports" active={false} />
          <NavItem label="Settings" active={false} />
        </nav>
      </aside>

      <main className="main-content">
        <header className="page-header">
          <div>
            <p className="eyebrow">TEAM WORKSPACE</p>
            <h1>My Tasks</h1>
            <p className="page-description">Plan work, track progress, and keep your team moving.</p>
          </div>
          {!isCreatingTask && !editingTask && (
            <button
              type="button"
              className="primary-button"
              onClick={() => setIsCreatingTask(true)}
            >
              Create task
            </button>
          )}
        </header>

        {(isCreatingTask || editingTask) && (
          <TaskForm
            key={editingTask?.id ?? 'new-task'}
            task={editingTask}
            onSave={saveTask}
            onCancel={closeTaskForm}
          />
        )}

        <div className="tasks-board" aria-label="Task board">
          {TASK_STATUSES.map((status) => {
            const columnTasks = tasks.filter((task) => task.status === status);
            const columnId = `column-${status.toLowerCase().replace(/\s+/g, '-')}`;

            return (
              <section className="task-column" key={status} aria-labelledby={columnId}>
                <header className="column-heading">
                  <h2 id={columnId}>{status}</h2>
                  <span className="task-count" aria-label={`${columnTasks.length} tasks`}>
                    {columnTasks.length}
                  </span>
                </header>

                {columnTasks.length > 0 ? (
                  <div className="column-cards">
                    {columnTasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        onEdit={setEditingTask}
                        onDelete={deleteTask}
                        onStatusChange={updateTaskStatus}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="empty-column">No tasks here yet.</p>
                )}
              </section>
            );
          })}
        </div>
      </main>

    </div>
  );
}

export default App;