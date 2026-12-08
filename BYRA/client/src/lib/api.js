import axios from 'axios';

const http = axios.create({ baseURL: '/api', timeout: 180_000 });

http.interceptors.response.use(
  (r) => r,
  (err) => {
    const msg = err.response?.data?.error
      || (err.code === 'ECONNABORTED' ? 'The request timed out.' : null)
      || (err.response ? `Request failed (${err.response.status})` : 'Cannot reach the BYRA server. Is it running?');
    return Promise.reject(Object.assign(new Error(msg), { status: err.response?.status }));
  },
);

export const api = {
  health: () => http.get('/health').then((r) => r.data),
  ventures: () => http.get('/ventures').then((r) => r.data),
  venture: (id) => http.get(`/ventures/${id}`).then((r) => r.data),
  createVenture: (data) => http.post('/ventures', data).then((r) => r.data),
  updateVenture: (id, data) => http.patch(`/ventures/${id}`, data).then((r) => r.data),
  deleteVenture: (id) => http.delete(`/ventures/${id}`).then((r) => r.data),
  deleteAnalysis: (id, kind) => http.delete(`/ventures/${id}/analyses/${kind}`).then((r) => r.data),
  importVentures: (ventures) => http.post('/ventures/import', { ventures }).then((r) => r.data),
  ideas: (params) => http.post('/ideas', params).then((r) => r.data),
  analyze: (kind, ventureId) => http.post(`/analyze/${kind}`, { ventureId }).then((r) => r.data),
  thread: (key) => http.get(`/threads/${encodeURIComponent(key)}`).then((r) => r.data),
  clearThread: (key) => http.delete(`/threads/${encodeURIComponent(key)}`).then((r) => r.data),

  /** Streams the mentor reply; calls onChunk(text) as tokens arrive. */
  async chat({ messages, ventureId, threadKey, onChunk, signal }) {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, ventureId, threadKey }),
      signal,
    });
    if (!res.ok || !res.body) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'The mentor is unavailable right now.');
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let full = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      full += chunk;
      onChunk?.(full);
    }
    return full;
  },
};
