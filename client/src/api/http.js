import axios from 'axios';

const TOKEN_KEY = 'jobtrack_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// Name of the browser event fired when the server rejects our token.
export const SESSION_EXPIRED_EVENT = 'jobtrack:session-expired';

/**
 * One axios instance for the whole app.
 * - baseURL '/api' goes through the Vite proxy in development.
 *   For a separate deployment set VITE_API_URL (e.g. https://api.example.com/api).
 * - The request interceptor attaches the JWT to every call.
 * - The response interceptor reacts to 401: the token is invalid or expired,
 *   so it is removed and the AuthContext logs the user out.
 */
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10_000,
});

http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const hadToken = Boolean(error.config?.headers?.Authorization);
    if (error.response?.status === 401 && hadToken) {
      tokenStore.clear();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
    return Promise.reject(error);
  },
);

/** Human-readable message from any API/network error. */
export function getErrorMessage(error) {
  if (error.response?.data?.error?.message) return error.response.data.error.message;
  if (error.code === 'ECONNABORTED') return 'The server took too long to respond. Please try again.';
  if (!error.response) return 'Cannot reach the server. Check that the API is running.';
  return 'Something went wrong. Please try again.';
}

/** Field errors from a 400 response as { fieldName: message }. */
export function getFieldErrors(error) {
  const details = error.response?.data?.error?.details || [];
  return Object.fromEntries(details.map((d) => [d.field, d.message]));
}
