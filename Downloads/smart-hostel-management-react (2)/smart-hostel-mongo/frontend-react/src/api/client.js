import axios from 'axios';

// Base URL is empty on purpose: in dev, Vite's proxy (vite.config.js)
// forwards /api/* to the backend; in production, the React build is
// served BY the same Express server, so /api/* is already same-origin.
// One codebase, no environment-specific URLs to manage.
const client = axios.create({ baseURL: '/api' });

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Centralize error shape so every component can just read err.message
client.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const message = err.response?.data?.error || err.message || 'Something went wrong';
    return Promise.reject(new Error(message));
  }
);

export default client;
