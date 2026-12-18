import { http } from './http.js';

// Each function returns the "data" part of the API's { data } response.
export const authApi = {
  register: (body) => http.post('/auth/register', body).then((r) => r.data.data),
  login: (body) => http.post('/auth/login', body).then((r) => r.data.data),
  me: () => http.get('/auth/me').then((r) => r.data.data.user),
};
