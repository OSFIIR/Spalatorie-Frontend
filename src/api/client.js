/**
 * @fileoverview Clientul HTTP al panoului de super admin, construit pe axios.
 *
 * Toate cererile trec prin instanța `api` de aici:
 * - trimit cookie-ul httpOnly `access_token` (`withCredentials`), același cookie ca în aplicația principală,
 *   deci un login într-una e valabil și în cealaltă (vezi `docs/GHID.md`);
 * - despachetează răspunsul standard al backendului `{ responseStatus, body }` și întorc doar `body`;
 * - transformă orice eșec într-un `ApiError` cu un mesaj în română, gata de afișat;
 * - trimite token-ul CSRF (antetul `X-XSRF-TOKEN`, copiat din cookie-ul `XSRF-TOKEN`) la cererile care
 *   modifică ceva (POST, PUT, PATCH, DELETE); fără el, backendul le refuză cu 403;
 * - când cookie-ul de acces (valabil 15 minute) a expirat, cere unul nou prin `/auth/refresh` și reia
 *   singur cererea, fără ca super adminul să observe (vezi „REFRESH TOKEN” mai jos);
 * - anunță ascultătorii `onUnauthorized` când sesiunea nu mai e validă (401/403 fără cod de business);
 * - notează în `failures.js` cererile la care API-ul a picat sau nu există (server oprit, 404, 5xx),
 *   ca super adminul să le vadă pe ecran, nu doar în consolă.
 */
import axios from 'axios';
import { API_PREFIX } from '@/config/env';
import { isApiDown, reportFailure } from '@/api/failures';

/** Adresa de reînnoire a sesiunii. Cookie-ul `refresh_token` e trimis de browser doar aici. */
const REFRESH_PATH = '/auth/refresh';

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
   * @param {string | null} [serverMessage] Textul trimis de server (are prioritate: e cel mai precis).
   */
  constructor(status, code, serverMessage = null) {
    super(serverMessage || MESSAGES[code] || `Eroare (${code})`);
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
const AUTH_PATHS = ['/auth/me', '/auth/login', '/auth/logout', REFRESH_PATH];
const isAuthRequest = (config) => AUTH_PATHS.includes(config?.url ?? '');

/**
 * Cererile la care NU încercăm refresh la 401: login și logout (un 401 acolo e răspunsul corect) și
 * refresh-ul însuși (altfel s-ar chema pe el la infinit). `/auth/me` încearcă refresh: așa, după o pauză
 * lungă, un refresh de pagină te lasă în cont în loc să te trimită la login.
 */
const NO_REFRESH_PATHS = ['/auth/login', '/auth/logout', REFRESH_PATH];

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
 * Citește valoarea cookie-ului `XSRF-TOKEN` pus de backend.
 *
 * Axios îl trimite singur doar când API-ul e pe aceeași adresă ca pagina. Panoul de super admin poate fi pe
 * alt subdomeniu decât API-ul, așa că îl citim noi și îl punem în antet la fiecare cerere care modifică ceva.
 *
 * @returns {string | null}
 */
function readXsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

api.interceptors.request.use((config) => {
  // Panoul e în română: serverul trimite mesajele de eroare în română.
  config.headers['Accept-Language'] = 'ro';
  const method = (config.method ?? 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    const token = readXsrfToken();
    if (token) config.headers.set('X-XSRF-TOKEN', token);
  }
  return config;
});

/*
 * REFRESH TOKEN
 * La login, backendul pune două cookie-uri httpOnly: `access_token` (15 minute) și `refresh_token` (30 de zile,
 * trimis doar la `/auth/refresh`). Când `access_token` expiră, serverul răspunde 401. Atunci cerem o singură dată
 * `/auth/refresh`, care pune cookie-uri noi, și repetăm cererea inițială.
 *
 * `refreshPromise` ține minte o reînnoire aflată în curs: dacă 5 cereri primesc 401 deodată, toate așteaptă
 * același refresh, nu pornesc 5 (al doilea ar folosi un refresh_token deja înlocuit și ar eșua).
 */
/** @type {Promise<void> | null} */
let refreshPromise = null;

/**
 * Cere backendului cookie-uri noi de sesiune. Folosită și de conexiunea live înainte de reconectare.
 *
 * @returns {Promise<void>} Se rezolvă dacă sesiunea a fost reînnoită; aruncă `ApiError` dacă nu (ex. refresh
 *   token expirat), caz în care utilizatorul trebuie să se logheze din nou.
 */
export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = api
      .post(REFRESH_PATH)
      .then(() => undefined)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

/**
 * Creează eroarea și, dacă înseamnă că API-ul a picat sau nu există, o notează în jurnalul de căderi.
 *
 * @param {import('axios').InternalAxiosRequestConfig | undefined} config Cererea care a eșuat (metodă, adresă).
 * @param {number} status
 * @param {string} code
 * @param {string | null} [serverMessage] Textul de eroare trimis de server, dacă există.
 * @returns {ApiError}
 */
function fail(config, status, code, serverMessage = null) {
  const error = new ApiError(status, code, serverMessage);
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
  async ({ status, data, config }) => {
    const code = data && typeof data === 'object' ? data.responseStatus : undefined;

    // Cookie-ul de acces a expirat: îl reînnoim o dată și repetăm cererea. `_retried` oprește o a doua încercare.
    if (status === 401 && config && !config._retried && !NO_REFRESH_PATHS.includes(config.url ?? '')) {
      config._retried = true;
      try {
        await refreshSession();
        return api(config);
      } catch {
        // Refresh-ul a eșuat (sesiune expirată de tot): continuăm mai jos, ca o cerere refuzată obișnuită.
      }
    }

    if (status < 200 || status >= 300) {
      // 401 = nu mai ești logat. Un 403 cu cod („Nu ai permisiunea”, „CSRF”) nu înseamnă delogare.
      if ((status === 401 || (status === 403 && !code)) && !isAuthRequest(config)) {
        unauthorizedListeners.forEach((listener) => listener());
      }
      throw fail(config, status, code ?? `HTTP_${status}`, data?.message ?? null);
    }
    if (code && code !== 'OK') throw new ApiError(400, code, data?.message ?? null);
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
