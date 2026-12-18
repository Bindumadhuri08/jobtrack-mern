import { http } from './http.js';

export const applicationsApi = {
  /** @returns {Promise<{ data: object[], meta: { page, limit, total, pages } }>} */
  list: (params) => http.get('/applications', { params }).then((r) => r.data),
  stats: () => http.get('/applications/stats').then((r) => r.data.data),
  get: (id) => http.get(`/applications/${id}`).then((r) => r.data.data),
  create: (body) => http.post('/applications', body).then((r) => r.data.data),
  update: (id, body) => http.patch(`/applications/${id}`, body).then((r) => r.data.data),
  remove: (id) => http.delete(`/applications/${id}`),
};
