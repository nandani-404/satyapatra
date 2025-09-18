const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080';

async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  const isForm = options.body instanceof FormData;
  const token = typeof window !== 'undefined' ? (localStorage.getItem('access_token') || '') : '';
  const response = await fetch(url, {
    credentials: 'include',
    headers: isForm ? (options.headers || {}) : { 'Content-Type': 'application/json', ...(options.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...options,
    body: isForm ? options.body : (options.body && typeof options.body !== 'string' ? JSON.stringify(options.body) : options.body)
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed: ${response.status}`);
  }
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) return response.json();
  if (contentType.includes('application/xml') || contentType.includes('text/xml')) return response.text();
  return response.arrayBuffer();
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: 'POST', body }),
  patch: (p, body) => request(p, { method: 'PATCH', body }),
  del: (p) => request(p, { method: 'DELETE' })
};

export default api;

