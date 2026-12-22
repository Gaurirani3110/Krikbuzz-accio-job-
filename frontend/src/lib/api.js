const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export function getToken() {
  return localStorage.getItem('kb_token');
}

export function setToken(token) {
  localStorage.setItem('kb_token', token);
}

export function clearToken() {
  localStorage.removeItem('kb_token');
}

export async function apiRequest(path, { method = 'GET', body, token, headers = {} } = {}) {
  const authToken = token ?? getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }

  if (!res.ok) {
    const message = (data && (data.detail || data.message)) || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
}

export function wsUrl(matchId, since = 0) {
  const base = API_BASE.replace(/^http/, 'ws');
  return `${base}/ws?matchId=${encodeURIComponent(matchId)}&since=${encodeURIComponent(since)}`;
}

export { API_BASE };
