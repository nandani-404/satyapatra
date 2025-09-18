

export const authApi = {
  registerInstitute: (payload) => api.post('/auth/register-institute-simple', payload),
  login: (payload) => api.post('/auth/login', payload),
  refresh: (refresh_token) => api.post('/auth/refresh', { refresh_token }),
  logout: (refresh_token) => api.post('/auth/logout', { refresh_token })
};

export default authApi;

import api from './client.js';

export function getAuthStartUrl() {
  return `${import.meta.env.VITE_API_BASE || 'http://localhost:8080'}/auth/start`;
}

export async function fetchMe() {
  return api.get('/user/me');
}

export async function refreshToken() {
  return api.post('/auth/refresh', {});
}

export async function revoke(token) {
  return api.post('/auth/revoke', { token });
}

export async function logout() {
  const res = await api.post('/auth/logout', {});
  return res;
}

