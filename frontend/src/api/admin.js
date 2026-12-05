import api from './axios';

export const adminAPI = {
  getFoundationStats: () => api.get('/admin/foundation/stats'),
  listTeachers: (params) => api.get('/admin/teachers', { params }),
  getTeacherDetail: (id) => api.get(`/admin/teachers/${id}`),
  verifyTeacher: (id, data) => api.patch(`/admin/teachers/${id}/verify`, data),
  updateTeacherStatus: (id, data) => api.patch(`/admin/teachers/${id}/status`, data),
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
  listRelationships: (params) => api.get('/admin/relationships', { params }),
  assignStudent: (data) => api.post('/admin/relationships/assign', data),
  reassignAssignment: (data) => api.post('/admin/relationships/reassign', data),
  listComplaints: (params) => api.get('/admin/complaints', { params }),
  resolveComplaint: (id, data) => api.patch(`/admin/complaints/${id}/resolve`, data),
  getContactAccessLogs: () => api.get('/admin/contact-access-logs'),
  listEnrollments: (params) => api.get('/admin/enrollments', { params }),
  listDemoBookings: (params) => api.get('/admin/demo-bookings', { params }),
  getSubjectShortages: () => api.get('/admin/roadmaps/shortages'),
};
