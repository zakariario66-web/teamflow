import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listTasks } from '../api/tasks';
import { useAuth } from '../auth/useAuth';
import NavItem from './NavItem';
import './WorkloadPage.css';

function getMemberWorkloads(tasks) {
  const workloadByName = new Map();

  for (const task of tasks) {
    const name = typeof task.assignedTo === 'string' && task.assignedTo.trim()
      ? task.assignedTo.trim()
      : 'Unassigned';
    workloadByName.set(name, (workloadByName.get(name) ?? 0) + 1);
  }

  return [...workloadByName.entries()]
    .map(([name, taskCount]) => ({ name, taskCount }))
    .sort((first, second) => (
      second.taskCount - first.taskCount || first.name.localeCompare(second.name)
    ));
}

function WorkloadPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);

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

  const members = getMemberWorkloads(tasks);
  const busiestCount = members[0]?.taskCount ?? 0;
  const secondBusiestCount = members[1]?.taskCount ?? 0;
  const highestLoadIsClear = (
    members.length > 1
    && busiestCount - secondBusiestCount >= 2
    && busiestCount >= secondBusiestCount * 1.5
  );

  function retryLoad() {
    setLoadError('');
    setIsLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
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
          <NavItem label="My Tasks" active={false} to="/" />
          <NavItem label="Team Workload" active={true} to="/workload" />
          <NavItem label="Reports" active={false} to="/reports" />
          <NavItem label="Settings" active={false} />
        </nav>
      </aside>

      <main className="main-content">
        <header className="page-header">
          <div>
            <p className="eyebrow">TEAM WORKSPACE</p>
            <h1>Team Workload</h1>
            <p className="page-description">
              Assigned task counts relative to the busiest member; individual capacity
              values are not available.
            </p>
          </div>
          <button type="button" className="secondary-button" onClick={handleLogout}>
            Log out
          </button>
        </header>

        {isLoading && <p role="status">Loading team workload...</p>}

        {!isLoading && loadError && (
          <div role="alert">
            <p>Could not load team workload: {loadError}</p>
            <button type="button" onClick={retryLoad}>
              Retry
            </button>
          </div>
        )}

        {!isLoading && !loadError && members.length === 0 && (
          <p className="workload-empty-state">
            No assigned tasks to summarize yet.
          </p>
        )}

        {!isLoading && !loadError && members.length > 0 && (
          <section className="workload-list" aria-label="Team member workloads">
            {members.map((member, index) => {
              const isHighLoad = highestLoadIsClear && index === 0;
              const percentage = Math.round((member.taskCount / busiestCount) * 100);

              return (
                <article className="task-card" key={member.name}>
                  <div className="workload-member-heading">
                    <h2>{member.name}</h2>
                    <span className={`priority-badge${isHighLoad ? ' priority-high' : ''}`}>
                      {member.taskCount} {member.taskCount === 1 ? 'task' : 'tasks'}
                      {isHighLoad ? ' · Higher load' : ''}
                    </span>
                  </div>
                  <div
                    className="workload-bar-track"
                    role="progressbar"
                    aria-label={`${member.name} assigned task load`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percentage}
                  >
                    <div
                      className={`workload-bar-fill${isHighLoad ? ' is-high-load' : ''}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}

export default WorkloadPage;
