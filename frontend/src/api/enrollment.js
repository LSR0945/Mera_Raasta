import api from './axios';

export const enrollmentAPI = {
  getStageTeachers: (stageIndex) =>
    api.get('/roadmap/recommended-teachers', { params: stageIndex ? { stageIndex } : undefined }),
  joinWaitlist: (data) => api.post('/enrollments/waitlist', data),
  listWaitlist: () => api.get('/enrollments/waitlist'),
  cancelWaitlist: (id) => api.delete(`/enrollments/waitlist/${id}`),

  createDemoBooking: (data) => api.post('/enrollments/demo-bookings', data),
  listMyDemoBookings: () => api.get('/enrollments/demo-bookings'),
  cancelDemoBooking: (id) => api.patch(`/enrollments/demo-bookings/${id}/cancel`),

  requestEnrollment: (data) => api.post('/enrollments', data),
  listMyEnrollments: () => api.get('/enrollments'),
  cancelEnrollment: (id) => api.patch(`/enrollments/${id}/cancel`),

  submitTeacherReview: (teacherId, data) => api.post(`/teachers/${teacherId}/reviews`, data),

  // Teacher side
  listTeacherDemoBookings: () => api.get('/teacher/demo-bookings'),
  respondDemoBooking: (id, data) => api.patch(`/teacher/demo-bookings/${id}/respond`, data),
  listTeacherEnrollments: () => api.get('/teacher/enrollments'),
  respondEnrollment: (id, data) => api.patch(`/teacher/enrollments/${id}/respond`, data),
};
