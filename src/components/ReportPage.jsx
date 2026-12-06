import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listTasks } from '../api/tasks';
import { useAuth } from '../auth/useAuth';
import NavItem from './NavItem';

function getMemberReports(tasks) {
  const reportsByName = new Map();

  for (const task of tasks) {
    const name = typeof task.assignedTo === 'string' && task.assignedTo.trim()
      ? task.assignedTo.trim()
      : 'Unassigned';
    const report = reportsByName.get(name) ?? { name, totalTasks: 0, completedTasks: 0 };
    report.totalTasks += 1;
    if (task.status === 'Done') {
      report.completedTasks += 1;
    }
    reportsByName.set(name, report);
  }

  return [...reportsByName.values()]
    .sort((first, second) => first.name.localeCompare(second.name));
}

function ReportPage() {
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

  const reports = getMemberReports(tasks);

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
          <NavItem label="Team Workload" active={false} to="/workload" />
          <NavItem label="Reports" active={true} to="/reports" />
          <NavItem label="Settings" active={false} />
        </nav>
      </aside>

      <main className="main-content">
        <header className="page-header">
          <div>
            <p className="eyebrow">TEAM WORKSPACE</p>
            <h1>Reports</h1>
            <p className="page-description">
              Review assigned and completed task counts for each team member.
            </p>
          </div>
          <button type="button" className="secondary-button" onClick={handleLogout}>
            Log out
          </button>
        </header>

        <p className="report-note">
          This report summarizes task counts only. There is no activity_log table yet
          for a true contribution history.
        </p>

        {isLoading && <p role="status">Loading report...</p>}

        {!isLoading && loadError && (
          <div role="alert">
            <p>Could not load report: {loadError}</p>
            <button type="button" onClick={retryLoad}>
              Retry
            </button>
          </div>
        )}

        {!isLoading && !loadError && reports.length === 0 && (
          <p className="workload-empty-state">
            No assigned tasks to report yet.
          </p>
        )}

        {!isLoading && !loadError && reports.length > 0 && (
          <section className="report-grid" aria-label="Team task reports">
            {reports.map((report) => (
              <article className="task-card report-card" key={report.name}>
                <h2>{report.name}</h2>
                <div className="report-stat-grid">
                  <div className="report-stat">
                    <span>Total assigned tasks</span>
                    <strong>{report.totalTasks}</strong>
                  </div>
                  <div className="report-stat">
                    <span>Completed (Done)</span>
                    <strong>{report.completedTasks}</strong>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

export default ReportPage;
