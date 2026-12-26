import axios from 'axios';

// In dev, talk to the backend on the SAME host the page was opened from, port 8080.
// This makes the app work both on localhost (Mac) and over LAN/hotspot (e.g. iPad
// hitting http://192.0.0.2:5173 -> http://192.0.0.2:8080/api) with no config change.
// In a production build, use the configured VITE_API_BASE_URL.
const BASE_URL = import.meta.env.DEV
  ? `http://${window.location.hostname}:8080/api`
  : import.meta.env.VITE_API_BASE_URL || 'https://api.stitchperfect.in/api';

// Note: no default Content-Type — axios auto-sets application/json for object
// bodies and multipart/form-data (with boundary) for FormData uploads.
const apiClient = axios.create({
  baseURL: BASE_URL,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  const userUid = localStorage.getItem('userUid');
  const boutiqueUid = localStorage.getItem('boutiqueUid');

  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (userUid) config.headers['X-User-ID'] = userUid;
  if (boutiqueUid) config.headers['X-Boutique-ID'] = boutiqueUid;

  return config;
});

// A 401 normally means the session expired, so we clear it and go back to sign-in.
// The sign-in request itself is the exception: there a 401 means "wrong password", and
// it belongs to the login page. Reloading there would wipe the error message before it
// could be read — the page would just blank the form and look like nothing happened.
const isSignInRequest = (url?: string) => !!url && url.includes('/users/login');

apiClient.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && !isSignInRequest(err.config?.url)) {
      // Only call it an expired session if there was one to expire.
      const hadSession = !!localStorage.getItem('token');
      localStorage.clear();
      window.location.href = hadSession ? '/login?expired=1' : '/login';
    }
    return Promise.reject(err);
  }
);

export default apiClient;
