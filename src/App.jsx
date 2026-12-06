import { useEffect, useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { useNavigate } from 'react-router-dom';
import './App.css';
import NavItem from './components/NavItem';
import TaskForm from './components/TaskForm';
import TaskCard from './components/TaskCard';
import { TASK_STATUSES } from './constants/taskOptions';
import { useAuth } from './auth/useAuth';
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from './api/tasks';

function TaskColumn({ status, tasks, onEdit, onDelete, onStatusChange }) {
  const { isOver, setNodeRef } = useDroppable({
    id: `status-${status}`,
    data: { status },
  });
  const columnTasks = tasks.filter((task) => task.status === status);
  const columnId = `column-${status.toLowerCase().replace(/\s+/g, '-')}`;

  return (
    <section
      ref={setNodeRef}
      className={`task-column${isOver ? ' is-drag-over' : ''}`}
      aria-labelledby={columnId}
    >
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
              onEdit={onEdit}
              onDelete={onDelete}
              onStatusChange={onStatusChange}
            />
          ))}
        </div>
      ) : (
        <p className="empty-column">No tasks here yet.</p>
      )}
    </section>
  );
}

function App() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [editingTask, setEditingTask] = useState(null);
  const [isCreatingTask, setIsCreatingTask] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor),
  );

  useEffect(() => {
    let isCurrentRequest = true;

    listTasks()
      .then((loadedTasks) => {
        if (isCurrentRequest) {
          setTasks(loadedTasks);
        }
      })
      .catch((error) => {
        if (isCurrentRequest) {
          setLoadError(error instanceof Error ? error.message : String(error));
        }
      })
      .finally(() => {
        if (isCurrentRequest) {
          setIsLoading(false);
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [loadAttempt]);

  function retryLoad() {
    setLoadError('');
    setIsLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
  }

  async function saveTask(taskData) {
    setActionError('');

    try {
      if (editingTask) {
        const savedTask = await updateTask(editingTask.id, taskData);
        setTasks((currentTasks) => currentTasks.map((task) => (
          task.id === editingTask.id ? savedTask : task
        )));
      } else {
        const createdTask = await createTask(taskData);
        setTasks((currentTasks) => [...currentTasks, createdTask]);
      }

      setEditingTask(null);
      setIsCreatingTask(false);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    }
  }

  async function handleDeleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) {
      return;
    }

    setActionError('');

    try {
      await deleteTask(task.id);
      setTasks((currentTasks) => currentTasks.filter((item) => item.id !== task.id));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    }
  }

  async function updateTaskStatus(taskId, status) {
    setActionError('');

    try {
      const updatedTask = await updateTask(taskId, { status });
      setTasks((currentTasks) => currentTasks.map((task) => (
        task.id === taskId ? updatedTask : task
      )));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    }
  }

  function handleDragEnd({ active, over }) {
    if (!over) {
      return;
    }

    const task = tasks.find((item) => item.id === active.data.current?.taskId);
    const nextStatus = over.data.current?.status;
    if (task && nextStatus && task.status !== nextStatus) {
      updateTaskStatus(task.id, nextStatus);
    }
  }

  function closeTaskForm() {
    setEditingTask(null);
    setIsCreatingTask(false);
    setActionError('');
  }

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="app">

      <aside className="sidebar">
        <h2>TeamFlow</h2>
        <nav>
          <NavItem label="Dashboard" active={false} />
          <NavItem label="My Tasks" active={true} to="/" />
          <NavItem label="Team Workload" active={false} to="/workload" />
          <NavItem label="Reports" active={false} to="/reports" />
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
          <div className="header-actions">
            {!isLoading && !loadError && !isCreatingTask && !editingTask && (
              <button
                type="button"
                className="primary-button"
                onClick={() => setIsCreatingTask(true)}
              >
                Create task
              </button>
            )}
            <button
              type="button"
              className="secondary-button"
              onClick={handleLogout}
            >
              Log out
            </button>
          </div>
        </header>

        {actionError && <p role="alert">{actionError}</p>}

        {isLoading && <p role="status">Loading tasks...</p>}

        {!isLoading && loadError && (
          <div role="alert">
            <p>Could not load tasks: {loadError}</p>
            <button type="button" onClick={retryLoad}>
              Retry
            </button>
          </div>
        )}

        {(isCreatingTask || editingTask) && (
          <TaskForm
            key={editingTask?.id ?? 'new-task'}
            task={editingTask}
            onSave={saveTask}
            onCancel={closeTaskForm}
          />
        )}

        {!isLoading && !loadError && (
          <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
            <div className="tasks-board" aria-label="Task board">
              {TASK_STATUSES.map((status) => (
                <TaskColumn
                  key={status}
                  status={status}
                  tasks={tasks}
                  onEdit={setEditingTask}
                  onDelete={handleDeleteTask}
                  onStatusChange={updateTaskStatus}
                />
              ))}
            </div>
          </DndContext>
        )}
      </main>

    </div>
  );
}

export default App;