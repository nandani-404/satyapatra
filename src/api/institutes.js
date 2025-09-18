import { api } from './client.js';

export const institutesApi = {
	listStudents: () => api.get('/api/institutes/students'),
	createStudent: (payload) => api.post('/api/institutes/students', payload),
	updateStudent: (id, payload) => api.patch(`/api/institutes/students/${id}`, payload),
	resetStudentPassword: (id) => api.post(`/api/institutes/students/${id}/reset-password`)
};

export default institutesApi;


