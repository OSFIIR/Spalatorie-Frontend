import axios from 'axios';
import { ApiError, STATUS_BY_CODE } from '@/api/errors';
import { getLanguage } from '@/i18n/i18n';

const AXIOS = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api/v1`,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
});

// Axios trimite automat X-XSRF-TOKEN doar pe același origin; dacă API-ul e pe subdomeniu
// separat, citim explicit cookie-ul XSRF-TOKEN pentru cererile care modifică starea.
AXIOS.interceptors.request.use((config) => {
  // Limba aleasă în aplicație: serverul răspunde cu mesajele de eroare în aceeași limbă.
  config.headers = config.headers || {};
  config.headers['Accept-Language'] = getLanguage();
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method) && typeof document !== 'undefined') {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
    if (match) {
      config.headers = config.headers || {};
      if (!config.headers['X-XSRF-TOKEN']) {
        config.headers['X-XSRF-TOKEN'] = decodeURIComponent(match[1]);
      }
    }
  }
  return config;
});

const unauthorizedListeners = new Set();

export const onUnauthorized = (fn) => {
  unauthorizedListeners.add(fn);
  return () => unauthorizedListeners.delete(fn);
};

const SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
];

let refreshPromise = null;

const refreshAccessToken = () => {
  if (!refreshPromise) {
    refreshPromise = AXIOS.post('/auth/refresh')
      .then((res) => {
        if (res.data?.responseStatus && res.data.responseStatus !== 'OK') {
          throw new Error('REFRESH_FAILED');
        }
        return true;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

/**
 * Cere backendului cookie-uri noi de sesiune (`/auth/refresh`). O folosește și conexiunea live înainte de
 * a se reconecta: după 15 minute cookie-ul de acces expiră și serverul ar refuza reconectarea.
 *
 * @returns {Promise<boolean>} Aruncă eroare dacă sesiunea nu mai poate fi reînnoită (trebuie login din nou).
 */
export const refreshSession = () => refreshAccessToken();

AXIOS.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const url = original?.url || '';

    if (
      status === 401 &&
      original &&
      !original._retry &&
      !SKIP_REFRESH_PATHS.some((path) => url.includes(path))
    ) {
      original._retry = true;
      try {
        await refreshAccessToken();
        return AXIOS(original);
      } catch {
        // Sesiunea nu mai poate fi reînnoită: întoarcem eroarea cererii inițiale („nu ești autentificat”),
        // nu pe cea a reînnoirii, ca utilizatorul să nu vadă un mesaj fără legătură (ex. „parolă greșită”).
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  },
);

export async function send(request) {
  let data;
  try {
    const response = await request;
    data = response.data;
  } catch (error) {
    if (!error.response) throw new ApiError(0, 'NETWORK');

    const status = error.response.status;
    data = error.response.data;
    // 401 = nu mai ești logat: anunțăm sesiunea (care verifică din nou cine e logat).
    // Un 403 cu cod („Nu ai permisiunea”, „CSRF”) nu înseamnă delogare, deci nu-l anunțăm.
    if (status === 401 || (status === 403 && !data?.responseStatus)) unauthorizedListeners.forEach((fn) => fn());
    if (!data?.responseStatus) {
      throw new ApiError(status, `HTTP_${status}`);
    }
  }

  if (!data?.responseStatus) return null;

  if (data.responseStatus !== 'OK') {
    const code = data.responseStatus;
    throw new ApiError(STATUS_BY_CODE[code] ?? 400, code, data.body, data.message || null);
  }
  return data.body;
}

export default AXIOS;
