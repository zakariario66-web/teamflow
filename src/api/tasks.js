const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

async function request(path, { method = 'GET', body } = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Cannot reach the TeamFlow API at ${API_BASE_URL}: ${reason}`);
  }

  if (!response.ok) {
    const details = await response.text();
    throw new Error(
      `TeamFlow API request failed (${response.status} ${response.statusText})${details ? `: ${details}` : ''}`,
    );
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export function listTasks() {
  return request('/tasks');
}

export function createTask(task) {
  return request('/tasks', { method: 'POST', body: task });
}

export function updateTask(taskId, changes) {
  return request(`/tasks/${encodeURIComponent(taskId)}`, {
    method: 'PATCH',
    body: changes,
  });
}

export function deleteTask(taskId) {
  return request(`/tasks/${encodeURIComponent(taskId)}`, { method: 'DELETE' });
}
