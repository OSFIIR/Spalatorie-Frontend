/**
 * @fileoverview Starea sesiunii (cine e logat), ținută în memorie.
 *
 * DE CE NU ÎN localStorage?
 * Tot ce e în `localStorage` poate fi citit și modificat de oricine are acces la browser sau de un
 * script rău-intenționat. Datele userului (email, telefon, rol) nu au ce căuta acolo.
 * Autentificarea reală e cookie-ul `access_token`, setat de server și marcat `httpOnly`
 * (JavaScript nu-l poate citi deloc). La fiecare pornire întrebăm serverul „cine sunt?” (`/auth/me`),
 * iar răspunsul stă doar aici, în memorie. Un refresh îl pierde, dar îl cerem din nou.
 *
 * DE CE UN „STORE” SEPARAT DE REACT?
 * Serviciile din `src/api` (care nu sunt componente React) trebuie să știe căminul activ, ca să facă
 * cererea corectă. Ele nu pot folosi hook-uri. Așa că starea stă într-un modul JavaScript simplu,
 * iar React o citește prin `useSyncExternalStore` (vezi `SessionProvider.jsx`).
 *
 * CĂMINUL ACTIV ȘI SUPER ADMINUL
 * Un student lucrează mereu în căminul lui. Super adminul poate „intra” în orice cămin din panoul de
 * super admin: acesta deschide aplicația cu `?camin=P20`. Numele căminului ales îl ținem în
 * `sessionStorage` (doar pentru tab-ul curent), ca un refresh să nu-l scoată. Nu e o problemă de
 * securitate: e doar un nume, iar serverul verifică oricum la fiecare cerere că ești super admin.
 */
import { ApiError } from '@rares/api/errors';

const ACTING_KEY = 'spalatorie.actingCamin';

/** @returns {string | null} Căminul ales de super admin în acest tab. */
const readActing = () => {
  try {
    return sessionStorage.getItem(ACTING_KEY) || null;
  } catch {
    return null;
  }
};

/** @param {string | null} camin Salvează sau șterge căminul ales. */
const writeActing = (camin) => {
  try {
    if (camin) sessionStorage.setItem(ACTING_KEY, camin);
    else sessionStorage.removeItem(ACTING_KEY);
  } catch {
    return;
  }
};

/**
 * Dacă adresa conține `?camin=...` (venim din panoul de super admin), reține căminul și scoate
 * parametrul din bara de adrese, ca să nu rămână în link-uri copiate.
 */
const takeActingFromUrl = () => {
  try {
    const url = new URL(window.location.href);
    const camin = url.searchParams.get('camin');
    if (!camin) return;
    writeActing(camin.trim().toUpperCase());
    url.searchParams.delete('camin');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  } catch {
    return;
  }
};

/**
 * Versiunile vechi ale aplicației țineau userul în `localStorage`. Îl ștergem din browserele
 * care îl mai au, ca datele personale să nu mai rămână acolo.
 */
const purgeLegacyStorage = () => {
  try {
    localStorage.removeItem('spalatorie.user');
  } catch {
    return;
  }
};

purgeLegacyStorage();
takeActingFromUrl();

/**
 * Starea curentă. `Object.freeze` o face imutabilă: la fiecare schimbare creăm un obiect nou,
 * iar React vede că s-a schimbat și redesenează.
 *
 * `notice` e un mesaj de afișat pe pagina de login după o delogare forțată (ex. contul a fost șters).
 *
 * @type {{ status: 'loading' | 'ready' | 'error', user: object | null, error: string | null, actingCamin: string | null, notice: string | null }}
 */
let state = Object.freeze({ status: 'loading', user: null, error: null, actingCamin: readActing(), notice: null });

/** Funcțiile chemate la fiecare schimbare (React se înscrie aici). */
const listeners = new Set();

/** @param {object} patch Câmpurile de schimbat. */
const setState = (patch) => {
  state = Object.freeze({ ...state, ...patch });
  listeners.forEach((listener) => listener());
};

/**
 * @param {object | null} user
 * @returns {boolean} Dacă userul e super admin.
 */
export const isSuperAdmin = (user) => user?.role === 'SUPER_ADMIN';

/**
 * Căminul în care lucrează userul acum: căminul ales, pentru super admin, altfel căminul lui.
 *
 * @param {object | null} user
 * @param {string | null} actingCamin
 * @returns {string | null}
 */
export const activeCaminFor = (user, actingCamin) => {
  if (!user) return null;
  if (isSuperAdmin(user) && actingCamin) return actingCamin;
  return user.camin || null;
};

/** Store-ul sesiunii: citire, abonare și modificare. */
export const sessionStore = {
  /**
   * Abonare la schimbări (forma cerută de `useSyncExternalStore`).
   *
   * @param {() => void} listener
   * @returns {() => void} Dezabonare.
   */
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  /** @returns {typeof state} Starea curentă. */
  getSnapshot() {
    return state;
  },

  /**
   * Setează userul logat (sau `null` la logout). Dacă noul user nu e super admin,
   * uită căminul ales, ca un student să nu moștenească alegerea unui super admin.
   *
   * @param {object | null} user
   */
  setUser(user) {
    const actingCamin = isSuperAdmin(user) ? state.actingCamin : null;
    if (actingCamin !== state.actingCamin) writeActing(actingCamin);
    setState({ status: 'ready', user: user ?? null, error: null, actingCamin, notice: user ? null : state.notice });
  },

  /** @param {string} error Mesaj afișat când serverul nu răspunde. */
  setError(error) {
    setState({ status: 'error', error });
  },

  /**
   * Închide sesiunea și lasă un mesaj pentru pagina de login.
   *
   * @param {string} notice
   */
  endWithNotice(notice) {
    writeActing(null);
    setState({ status: 'ready', user: null, error: null, actingCamin: null, notice });
  },

  /** Șterge mesajul afișat pe pagina de login. */
  clearNotice() {
    if (state.notice) setState({ notice: null });
  },

  /** Trece înapoi în „se încarcă” (la „Încearcă din nou”). */
  setLoading() {
    setState({ status: 'loading', error: null });
  },

  /** @param {string | null} camin Căminul în care intră super adminul (`null` = căminul lui). */
  setActingCamin(camin) {
    writeActing(camin);
    setState({ actingCamin: camin || null });
  },
};

/** @returns {string | null} Căminul activ, pentru serviciile din `src/api`. */
export const getActiveCamin = () => activeCaminFor(state.user, state.actingCamin);

/** @returns {string | null} Id-ul userului logat (ca să marcăm „rezervările mele”). */
export const getCurrentUserId = () => state.user?.id ?? null;

/**
 * Ca `getActiveCamin`, dar aruncă eroare dacă nu există cămin (nimeni logat).
 * Serviciile o folosesc ca să nu trimită cereri fără sens.
 *
 * @returns {string}
 * @throws {ApiError} 401 dacă nu e nimeni logat.
 */
export const requireActiveCamin = () => {
  const camin = getActiveCamin();
  if (!camin) throw new ApiError(401, 'UNAUTHENTICATED');
  return camin;
};
