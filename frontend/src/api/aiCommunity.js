import api, { API_URL } from './axios';

export const aiAPI = {
  chat: (data) => api.post('/ai/chat', data),
  chatStream: async function*(data) {
    const doFetch = (token) => fetch(`${API_URL}/ai/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token || ''}`,
      },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    let response = await doFetch(localStorage.getItem('accessToken'));

    if (response.status === 401) {
      const refreshRes = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (refreshRes.ok) {
        const refreshed = await refreshRes.json().catch(() => null);
        const newToken = refreshed?.data?.accessToken;
        if (newToken) {
          localStorage.setItem('accessToken', newToken);
          response = await doFetch(newToken);
        }
      }
    }

    if (!response.ok || !response.body) {
      let msg = 'Failed to connect to AI service';
      try {
        const errBody = await response.json();
        if (errBody?.message) msg = errBody.message;
      } catch {}
      const err = new Error(msg);
      err.status = response.status;
      throw err;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const parsed = JSON.parse(line.slice(6));
            yield parsed;
          } catch (e) { /* skip invalid JSON */ }
        }
      }
    }
  },
  clearHistory: () => api.delete('/ai/chat/history'),
  getHistory: () => api.get('/ai/chat/history'),

  listSessions: () => api.get('/ai/chat/sessions'),
  createSession: () => api.post('/ai/chat/sessions'),
  getSession: (id) => api.get(`/ai/chat/sessions/${id}`),
  deleteSession: (id) => api.delete(`/ai/chat/sessions/${id}`),
};
