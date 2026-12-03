import api from './axios';

export const roadmapAPI = {
  get: () => api.get('/roadmap'),
  create: (data) => api.post('/roadmap', data),
  generate: (data) => api.post('/roadmap/generate', data),
  wizard: (data) => api.post('/roadmap/wizard', data),
  regenerate: (data) => api.post('/roadmap/regenerate', data),
  update: (data) => api.put('/roadmap', data),
  updateNode: (nodeId, data) => api.put(`/roadmap/node/${nodeId}`, data),
  delete: () => api.delete('/roadmap'),
};

export const nbaAPI = {
  get: () => api.get('/next-best-action'),
  refresh: () => api.post('/next-best-action/refresh'),
  updateStatus: (actionIndex, status) => api.patch(`/next-best-action/${actionIndex}/status`, { status }),
  dismiss: (actionIndex) => api.put(`/next-best-action/dismiss/${actionIndex}`),
};
