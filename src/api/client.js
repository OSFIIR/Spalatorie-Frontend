/**
 * @fileoverview Clientul HTTP al aplicației, construit pe axios.
 *
 * Toate cererile către backend trec prin instanța `api` de aici, ca să fie tratate la fel:
 * - trimit cookie-ul httpOnly `access_token` (`withCredentials`), singura formă de autentificare;
 * - despachetează răspunsul standard al backendului `GeneralResponseWrapper` (`{ responseStatus, body }`)
 *   și întorc direct `body`;
 * - transformă orice eșec într-un `ApiError` cu `status` și `code`, ca paginile să afișeze
 *   mesajul potrivit prin `userMessage`;
 * - anunță ascultătorii `onUnauthorized` când serverul răspunde 401/403 fără cod de business,
 *   adică atunci când sesiunea a expirat sau cookie-ul nu mai e valid.
 */
import axios from 'axios';
import { API_PREFIX } from '@/config/env';
import { ApiError, STATUS_BY_CODE } from './errors';

/**
 * Construiește URL-ul absolut al unui endpoint, pentru locurile unde nu se poate folosi axios
 * (de exemplu link-uri de descărcare puse direct în `href`).
 *
 * @param {string} path Calea din API, începând cu `/` (ex. `/camin/P20`).
 * @returns {string} URL-ul complet, cu prefixul `/api/v1`.
 */
export const apiUrl = (path) => `${API_PREFIX}${path}`;

/** @type {Set<() => void>} */
const unauthorizedListeners = new Set();

/**
 * Înregistrează o funcție chemată când backendul refuză o cerere pentru că sesiunea nu mai e validă.
 * Folosit de `SessionProvider` ca să reverifice userul prin `/auth/me`.
 *
 * @param {() => void} listener Funcția de chemat.
 * @returns {() => void} Funcția care anulează înregistrarea (de pus în cleanup-ul unui `useEffect`).
 */
export const onUnauthorized = (listener) => {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
};

/**
 * Instanța axios comună. `validateStatus` acceptă orice status, iar interceptorul de mai jos decide
 * ce e succes și ce e eroare, pentru că backendul întoarce uneori 200 cu un `responseStatus` de eroare.
 */
const api = axios.create({
  baseURL: API_PREFIX,
  withCredentials: true,
  validateStatus: () => true,
});

/**
 * Citește codul de business din corpul răspunsului (`responseStatus`), dacă există.
 *
 * @param {unknown} data Corpul răspunsului deja parsat de axios.
 * @returns {string | undefined}
 */
const businessCode = (data) => (data && typeof data === 'object' ? data.responseStatus : undefined);

api.interceptors.response.use(
  (response) => {
    const { status, data } = response;
    const code = businessCode(data);
    const details = data?.body ?? null;

    if (status < 200 || status >= 300) {
      if ((status === 401 || status === 403) && !code) unauthorizedListeners.forEach((listener) => listener());
      throw new ApiError(status, code ?? `HTTP_${status}`, details);
    }
    if (code && code !== 'OK') throw new ApiError(STATUS_BY_CODE[code] ?? 400, code, details);

    return data && typeof data === 'object' && 'body' in data ? data.body : null;
  },
  (error) => {
    throw new ApiError(0, 'NETWORK', error?.message ?? null);
  }
);

/**
 * Metodele HTTP folosite de serviciile din `src/api`. Fiecare întoarce direct `body`-ul răspunsului.
 *
 * `put` acceptă `{ keepalive: true }` pentru cereri trimise chiar când pagina se închide
 * (ex. eliberarea unui hold la `pagehide`). Axios folosește atunci adaptorul `fetch`,
 * singurul care suportă `keepalive` în browser.
 */
export const http = {
  /** @param {string} path @returns {Promise<any>} */
  get: (path) => api.get(path),

  /** @param {string} path @param {unknown} [body] @returns {Promise<any>} */
  post: (path, body) => api.post(path, body),

  /**
   * @param {string} path
   * @param {unknown} [body]
   * @param {{ keepalive?: boolean }} [options]
   * @returns {Promise<any>}
   */
  put: (path, body, { keepalive = false } = {}) =>
    api.put(path, body, keepalive ? { adapter: 'fetch', fetchOptions: { keepalive: true } } : undefined),

  /** @param {string} path @returns {Promise<any>} */
  delete: (path) => api.delete(path),
};
