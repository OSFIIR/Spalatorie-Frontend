/**
 * @fileoverview Clientul HTTP al panoului de super admin, construit pe axios.
 *
 * Toate cererile trec prin instanța `api` de aici:
 * - trimit cookie-ul httpOnly `access_token` (`withCredentials`), același cookie ca în aplicația principală,
 *   deci un login într-una e valabil și în cealaltă (vezi `docs/GHID.md`);
 * - despachetează răspunsul standard al backendului `{ responseStatus, body }` și întorc doar `body`;
 * - transformă orice eșec într-un `ApiError` cu un mesaj în română, gata de afișat;
 * - anunță ascultătorii `onUnauthorized` când sesiunea nu mai e validă (401/403 fără cod de business);
 * - notează în `failures.js` cererile la care API-ul a picat sau nu există (server oprit, 404, 5xx),
 *   ca super adminul să le vadă pe ecran, nu doar în consolă.
 */
import axios from 'axios';
import { API_PREFIX } from '@/config/env';
import { isApiDown, reportFailure } from '@/api/failures';

/** Mesajele afișate pentru codurile cunoscute. */
const MESSAGES = {
  NETWORK: 'Nu s-a putut contacta serverul.',
  InvalidCredentials: 'Email sau parolă greșită.',
  NonExistentUser: 'Email sau parolă greșită.',
  NoPermission: 'Nu ai permisiunea pentru această acțiune.',
  NotSuperAdmin: 'Contul nu are acces la panoul de super admin.',
  TooManyRequests: 'Prea multe încercări. Mai încearcă peste un minut.',
  HTTP_429: 'Prea multe încercări. Mai încearcă peste un minut.',
  ExistentPopup: 'Există deja un pop-up în perioada aleasă.',
  NonExistentPopup: 'Pop-up-ul nu mai există.',
  LastAdmin: 'E singurul admin al căminului: căminul nu poate rămâne fără admin.',
  InvalidParameter: 'Date invalide.',
  ValidationError: 'Date invalide. Verifică câmpurile.',
  HTTP_403: 'Acces refuzat de server.',
  HTTP_404: 'Funcția nu există încă în backend.',
  HTTP_405: 'Metoda nu e acceptată de backend.',
  HTTP_500: 'Eroare internă în server.',
  HTTP_502: 'Serverul nu răspunde (502).',
  HTTP_503: 'Serverul nu e disponibil (503).',
  HTTP_504: 'Serverul a răspuns prea târziu (504).',
};

/**
 * Eroare de API. `message` e deja textul pentru utilizator, deci paginile pot afișa direct `error.message`.
 */
export class ApiError extends Error {
  /**
   * @param {number} status Codul HTTP (0 = serverul nu a putut fi contactat).
   * @param {string} code Codul de business (`responseStatus`) sau `HTTP_<status>`.
   */
  constructor(status, code) {
    super(MESSAGES[code] ?? `Eroare (${code})`);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/** @type {Set<() => void>} */
const unauthorizedListeners = new Set();

/**
 * Cererile de autentificare își tratează singure 401/403 (`me()` întoarce `null`, login-ul afișează eroarea).
 * Dacă ar anunța și ele „sesiune invalidă”, sesiunea ar chema iar `/auth/me` → 403 → iar `/auth/me`...
 * la infinit (bucla din Network).
 */
const AUTH_PATHS = ['/auth/me', '/auth/login', '/auth/logout'];
const isAuthRequest = (config) => AUTH_PATHS.includes(config?.url ?? '');

/**
 * Înregistrează o funcție chemată când serverul refuză cererea pentru că sesiunea nu mai e validă.
 *
 * @param {() => void} listener
 * @returns {() => void} Anulează înregistrarea.
 */
export const onUnauthorized = (listener) => {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
};

/**
 * Instanța axios. `validateStatus: () => true` lasă interceptorul să decidă singur ce e eroare,
 * pentru că backendul trimite uneori HTTP 200 cu un `responseStatus` de eroare.
 */
const api = axios.create({
  baseURL: API_PREFIX,
  withCredentials: true,
  validateStatus: () => true,
});

/**
 * Creează eroarea și, dacă înseamnă că API-ul a picat sau nu există, o notează în jurnalul de căderi.
 *
 * @param {import('axios').InternalAxiosRequestConfig | undefined} config Cererea care a eșuat (metodă, adresă).
 * @param {number} status
 * @param {string} code
 * @returns {ApiError}
 */
function fail(config, status, code) {
  const error = new ApiError(status, code);
  if (isApiDown(status)) {
    reportFailure({
      method: (config?.method ?? 'get').toUpperCase(),
      path: config?.url ?? '',
      status,
      message: error.message,
    });
  }
  return error;
}

api.interceptors.response.use(
  ({ status, data, config }) => {
    const code = data && typeof data === 'object' ? data.responseStatus : undefined;
    if (status < 200 || status >= 300) {
      if ((status === 401 || status === 403) && !code && !isAuthRequest(config)) {
        unauthorizedListeners.forEach((listener) => listener());
      }
      throw fail(config, status, code ?? `HTTP_${status}`);
    }
    if (code && code !== 'OK') throw new ApiError(400, code);
    return data && typeof data === 'object' && 'body' in data ? data.body : null;
  },
  // Aici ajungem când serverul nu a răspuns deloc (oprit, fără internet, CORS).
  (error) => {
    throw fail(error?.config, 0, 'NETWORK');
  },
);

/** Metodele HTTP folosite de serviciile din `src/api`. Întorc direct `body`-ul răspunsului. */
export const http = {
  /** @param {string} path @returns {Promise<any>} */
  get: (path) => api.get(path),
  /** @param {string} path @param {unknown} [body] @returns {Promise<any>} */
  post: (path, body) => api.post(path, body),
  /** @param {string} path @param {unknown} [body] @returns {Promise<any>} */
  put: (path, body) => api.put(path, body),
  /** @param {string} path @param {unknown} [body] @returns {Promise<any>} */
  patch: (path, body) => api.patch(path, body),
  /** @param {string} path @returns {Promise<any>} */
  delete: (path) => api.delete(path),
};
