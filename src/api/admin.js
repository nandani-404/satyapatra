import { api } from './client.js';

export const adminApi = {
  listInstitutes: (status) => api.get(`/api/admin/institutes${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  approveInstitute: (id) => api.post(`/api/admin/institutes/${id}/approve`),
  rejectInstitute: (id) => api.post(`/api/admin/institutes/${id}/reject`),
  listUsers: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return api.get(`/api/admin/users${qs ? `?${qs}` : ''}`);
  }
};

export default adminApi;


