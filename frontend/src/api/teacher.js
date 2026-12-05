import api from './axios';

export const teacherAPI = {
  list: (params) => api.get('/teachers', { params }),
  getPublicProfile: (id) => api.get(`/teachers/${id}`),
  getReviews: (id) => api.get(`/teachers/${id}/reviews`),
  getMyProfile: () => api.get('/teachers/me/profile'),
  updateMyProfile: (data) => api.put('/teachers/me/profile', data),
  updateMyAvailability: (data) => api.put('/teachers/me/availability', data),
  submitVerification: (data) => api.post('/teachers/me/verification', data),
};
