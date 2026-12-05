import api from './axios';

export const adminAPI = {
  getFoundationStats: () => api.get('/admin/foundation/stats'),
  listTeachers: (params) => api.get('/admin/teachers', { params }),
  getTeacherDetail: (id) => api.get(`/admin/teachers/${id}`),
  verifyTeacher: (id, data) => api.patch(`/admin/teachers/${id}/verify`, data),
  updateTeacherStatus: (id, data) => api.patch(`/admin/teachers/${id}/status`, data),
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
};
