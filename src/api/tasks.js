const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

export const ACCESS_TOKEN_KEY = 'teamflow_access_token';
export const AUTH_EXPIRED_EVENT = 'teamflow:auth-expired';

export function getAccessToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function storeAccessToken(token) {
  localStorage.setItem(ACCESS_TOKEN_KEY, token);
}

export function clearAccessToken() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
}

async function responseErrorText(response) {
  const text = await response.text();
  try {
    const body = JSON.parse(text);
    if (typeof body?.detail === 'string') {
      return body.detail;
    }
    if (Array.isArray(body?.detail)) {
      return body.detail
        .map((item) => item?.msg)
        .filter((message) => typeof message === 'string')
        .join('; ');
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
  }
  return text;
}

async function request(path, { method = 'GET', body, requiresAuth = false } = {}) {
  let response;
  const headers = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (requiresAuth) {
    const token = getAccessToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: Object.keys(headers).length > 0 ? headers : undefined,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Cannot reach the TeamFlow API at ${API_BASE_URL}: ${reason}`);
  }

  if (!response.ok) {
    if (response.status === 401 && requiresAuth) {
      clearAccessToken();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    const details = await responseErrorText(response);
    throw new Error(
      `TeamFlow API request failed (${response.status} ${response.statusText})${details ? `: ${details}` : ''}`,
    );
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export function registerUser(user) {
  return request('/auth/register', { method: 'POST', body: user });
}

export function loginUser(credentials) {
  return request('/auth/login', { method: 'POST', body: credentials });
}

export function listTasks() {
  return request('/tasks', { requiresAuth: true });
}

export function createTask(task) {
  return request('/tasks', { method: 'POST', body: task, requiresAuth: true });
}

export function updateTask(taskId, changes) {
  return request(`/tasks/${encodeURIComponent(taskId)}`, {
    method: 'PATCH',
    body: changes,
    requiresAuth: true,
  });
}

export function deleteTask(taskId) {
  return request(`/tasks/${encodeURIComponent(taskId)}`, {
    method: 'DELETE',
    requiresAuth: true,
  });
}
