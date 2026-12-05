import api from './axios';

export const classroomAPI = {
  listBatches: () => api.get('/teacher/classroom/batches'),
  createBatch: (data) => api.post('/teacher/classroom/batches', data),
  updateBatch: (batchId, data) => api.patch(`/teacher/classroom/batches/${batchId}`, data),
  listAssignedStudents: () => api.get('/teacher/classroom/students'),
  getAssignedStudentDetail: (studentId) => api.get(`/teacher/classroom/students/${studentId}`),
  addNote: (studentId, note) => api.post(`/teacher/classroom/students/${studentId}/notes`, { note }),
  revealContact: (studentId, data) => api.post(`/teacher/classroom/students/${studentId}/reveal-contact`, data),
  requestRemoval: (studentId, data) => api.post(`/teacher/classroom/students/${studentId}/request-removal`, data),
  restrictStudent: (studentId, reason) => api.post(`/teacher/classroom/students/${studentId}/restrict`, { reason }),
  updateGuardianConsent: (childId, data) => api.post(`/parent/children/${childId}/guardian-consent`, data),
  submitReport: (data) => api.post('/moderation/reports', data),
  getMyReports: () => api.get('/moderation/my-reports'),
};
