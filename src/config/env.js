/**
 * @fileoverview Configurația aplicației, citită din variabilele de mediu Vite.
 *
 * CE ESTE O VARIABILĂ DE MEDIU?
 * O valoare care nu stă în cod, ci într-un fișier `.env` (sau e dată la build).
 * Așa același cod merge și pe calculatorul tău (localhost), și pe server (spalatorie.osfiir.ro),
 * doar cu alt `.env`. Vite pune în cod DOAR variabilele care încep cu `VITE_`, prin `import.meta.env`.
 * Exemplu: în `.env` scrii `VITE_API_URL=https://spalatorie.osfiir.ro`, iar aici citești
 * `import.meta.env.VITE_API_URL`.
 *
 * ATENȚIE: tot ce e `VITE_*` ajunge în JavaScript-ul trimis în browser, deci oricine îl poate vedea.
 * Nu pune niciodată parole sau chei secrete aici.
 *
 * Restul aplicației importă constantele de mai jos, nu citește `import.meta.env` direct,
 * ca să existe un singur loc unde se decide de unde vine fiecare setare.
 */

const env = import.meta.env ?? {};

/**
 * Scoate spațiile și `/` de la final, ca să putem lipi căi fără să apară `//`.
 *
 * @param {unknown} value Valoarea citită din `.env`.
 * @returns {string}
 */
const trimSlash = (value) =>
  String(value ?? '')
    .trim()
    .replace(/\/+$/, '');

/** `true` când rulezi `npm run dev`, `false` în build-ul de producție. */
export const IS_DEV = Boolean(env.DEV);

/**
 * Adresa serverului backend (ex. `https://spalatorie.osfiir.ro`).
 * Gol înseamnă „același domeniu ca pagina”: cererile merg la `/api/...` pe serverul care a servit
 * pagina. În dezvoltare, Vite le trimite mai departe la backend prin `proxy` (vezi `vite.config.js`).
 */
export const API_ORIGIN = trimSlash(env.VITE_API_URL);

/** Prefixul tuturor endpoint-urilor REST: `<API_ORIGIN>/api/v1`. */
export const API_PREFIX = `${API_ORIGIN}/api/v1`;

/**
 * Calculează adresa WebSocket. WebSocket folosește `ws://` (sau `wss://` pe HTTPS), nu `http://`.
 * Dacă backendul e pe alt domeniu, îi schimbăm doar schema. Altfel folosim domeniul paginii.
 *
 * @returns {string} Ex. `wss://spalatorie.osfiir.ro`.
 */
const wsOrigin = () => {
  if (API_ORIGIN) return API_ORIGIN.replace(/^http/i, 'ws');
  const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws';
  return `${scheme}://${window.location.host}`;
};

/** Adresa la care se conectează clientul live (STOMP peste WebSocket), vezi `src/live/socket.js`. */
export const WS_URL = `${wsOrigin()}/ws`;

/** Adresa panoului de super admin, folosită de bannerul „Toate căminele”. */
export const SUPERADMIN_URL = trimSlash(env.VITE_SUPERADMIN_URL) || 'http://localhost:5174';

/** Lista căminelor cunoscute, folosită în formularele de înregistrare și de mutare. */
export const CAMINE = [...Array.from({ length: 27 }, (_, i) => `P${i + 1}`), 'LEU1', 'LEU2'];

const envCamin = String(env.VITE_CAMIN_NAME ?? '')
  .trim()
  .toUpperCase();

/** Căminul preselectat în formulare, dacă build-ul e făcut pentru un singur cămin. */
export const DEFAULT_CAMIN = CAMINE.includes(envCamin) ? envCamin : '';

/** Link opțional către o pagină externă de alegere a căminului. */
export const DORM_SELECT_URL = env.VITE_DORM_SELECT_URL ?? '';

/** Textul de avertizare despre limitele Gmail, afișat unde adminul setează emailul căminului. */
export const GMAIL_LIMIT_HINT =
  'Gmail trimite maxim ~100 de destinatari pe mesaj și ~500 pe zi (Google Workspace: ~2000 pe zi). Peste limită, emailurile către studenți nu mai pleacă până a doua zi.';

/**
 * ID-ul Google Analytics 4 (ex. `G-ABC123XYZ`), din contul GA → Admin → Data streams.
 * Gol = Google Analytics nu există în aplicație și nu apare nici în bannerul de cookie-uri.
 * Nu e un secret: oricum ajunge în pagină, ca la orice site cu GA.
 */
export const GA_ID = String(env.VITE_GA_ID ?? '').trim();

/**
 * ID-ul proiectului Microsoft Clarity (heatmap), din clarity.microsoft.com → Settings → Overview.
 * Gol = Clarity nu există în aplicație.
 */
export const CLARITY_ID = String(env.VITE_CLARITY_ID ?? '').trim();
