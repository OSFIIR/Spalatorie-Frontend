/**
 * @fileoverview Sesiunea pusă la dispoziția tuturor componentelor (React Context).
 *
 * CE E UN CONTEXT?
 * În React, datele trec de obicei de la părinte la copil prin props. Userul logat însă trebuie să
 * ajungă în zeci de componente (meniu, pagini, butoane de admin). În loc să-l pasăm din mână în mână,
 * îl punem într-un Context: `<SessionProvider>` învelește aplicația, iar orice componentă din interior
 * scrie `const { user } = useSession();` și primește direct datele.
 *
 * CE CONȚINE SESIUNEA?
 * - `status`: `'loading'` (încă întrebăm serverul), `'ready'` sau `'error'` (serverul nu răspunde);
 * - `user`: userul logat sau `null`;
 * - informații derivate: `isAdmin`, `isApproved`, `activeCamin` etc.;
 * - acțiuni: `login`, `logout`, `register`, `updateProfile`, `changeCamin`, `exitActing`.
 *
 * FLUXUL LA PORNIRE
 * 1. Aplicația pornește cu `status: 'loading'`.
 * 2. `loadSession` cheamă `GET /auth/me`. Browserul trimite automat cookie-ul `access_token`.
 * 3. Dacă cookie-ul e valid, serverul răspunde cu userul → îl salvăm. Altfel → `user = null` (login).
 * 4. `AppRoutes` vede statusul și arată fie pagina de login, fie aplicația.
 *
 * Starea propriu-zisă stă în `sessionStore.js`; aici doar o legăm de React.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { onUnauthorized } from '@/utils/Axios_config';
import { clearAll } from '@/live/cache';
import { logError } from '@/utils/logger';
import { activeCaminFor, isSuperAdmin, sessionStore } from './sessionStore';
import { authApi } from '@/api/authApi';
import { isAdminRole, toUser } from '@/models/userModel';

/** Contextul React. E gol până îl umple `SessionProvider`. */
const SessionContext = createContext(null);

/**
 * Salvează un user nou în store. Dacă s-a schimbat persoana sau căminul activ, golește cache-ul,
 * ca datele altcuiva (sau ale altui cămin) să nu mai apară pe ecran.
 *
 * @param {object | null} next Userul nou (`null` = delogat).
 * @returns {object | null} Același user, ca să poată fi folosit în `await login(...)`.
 */
const commitUser = (next) => {
  const { user: previous, actingCamin } = sessionStore.getSnapshot();
  const identityChanged = previous?.id !== next?.id;
  const caminChanged = activeCaminFor(previous, actingCamin) !== activeCaminFor(next, actingCamin);
  if (!next || identityChanged || caminChanged) clearAll();
  sessionStore.setUser(next);
  return next;
};

/**
 * Întreabă serverul cine e logat și salvează răspunsul.
 * Dacă serverul nu poate fi contactat, trece sesiunea în starea de eroare (cu buton „Încearcă din nou”).
 */
const loadSession = async () => {
  try {
    commitUser(await authApi.me());
  } catch (error) {
    logError('session:me', error);
    sessionStore.setError('Nu s-a putut contacta serverul. Verifică conexiunea.');
  }
};

/**
 * Componenta care pune sesiunea în Context. Se pune o singură dată, în `App.jsx`, în jurul rutelor.
 *
 * `useSyncExternalStore` e hook-ul oficial React pentru a citi date dintr-un store din afara React:
 * îi dăm funcția de abonare și funcția de citire, iar React redesenează când store-ul anunță o schimbare.
 *
 * `useCallback` păstrează aceeași funcție între randări. Fără el, la fiecare randare `login` ar fi
 * o funcție nouă, iar componentele care o primesc s-ar redesena degeaba.
 *
 * @param {{ children: import('react').ReactNode }} props
 */
export function SessionProvider({ children }) {
  const { status, user, error, actingCamin, notice } = useSyncExternalStore(sessionStore.subscribe, sessionStore.getSnapshot);

  useEffect(() => {
    loadSession();
  }, []);

  useEffect(() => onUnauthorized(() => {
    if (sessionStore.getSnapshot().user) loadSession();
  }), []);

  /** Reîncearcă `/auth/me` după o eroare de rețea. */
  const retry = useCallback(() => {
    sessionStore.setLoading();
    return loadSession();
  }, []);

  /** Login cu email și parolă. Serverul setează cookie-ul, noi salvăm userul. */
  const login = useCallback(async (email, password) => commitUser(await authApi.login(email, password)), []);

  /** Creează cont și loghează imediat userul (contul pornește neaprobat). */
  const register = useCallback(async (data) => commitUser(await authApi.register(data)), []);

  /** Modifică numele, telefonul sau camera userului logat. */
  const updateProfile = useCallback(
    async (changes) => commitUser(await authApi.updateProfile(sessionStore.getSnapshot().user?.email, changes)),
    []
  );

  /** Mută userul logat în alt cămin (contul redevine neaprobat). */
  const changeCamin = useCallback(
    async (data) => commitUser(await authApi.changeCamin(sessionStore.getSnapshot().user?.email, data)),
    []
  );

  /** Aplică userul trimis de server pe coada live `/user/queue/me` (ex. tocmai a fost aprobat). */
  const applyServerUser = useCallback((raw) => {
    const next = toUser(raw);
    if (next) commitUser(next);
  }, []);

  /**
   * Contul a fost șters de un admin cât timp userul era online (mesaj live).
   * Cookie-ul nu mai e bun la nimic, dar cerem totuși logout ca serverul să-l șteargă din browser.
   */
  const handleAccountDeleted = useCallback(() => {
    clearAll();
    authApi.logout().catch(() => {});
    sessionStore.endWithNotice('Contul tău a fost șters de un administrator.');
  }, []);

  /** Încheie sesiunea după ce userul și-a șters propriul cont. */
  const handleSelfDeleted = useCallback(() => {
    clearAll();
    sessionStore.endWithNotice('Contul și datele asociate au fost șterse.');
  }, []);

  /** Super adminul iese din căminul ales și revine în căminul lui. */
  const exitActing = useCallback(() => {
    clearAll();
    sessionStore.setActingCamin(null);
  }, []);

  /** Logout: serverul invalidează cookie-ul; noi golim sesiunea chiar dacă serverul nu răspunde. */
  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch (logoutError) {
      logError('session:logout', logoutError);
    } finally {
      sessionStore.setActingCamin(null);
      commitUser(null);
    }
  }, []);

  /**
   * Valoarea pusă în Context. `useMemo` o recalculează doar când se schimbă ceva din listă,
   * ca toate componentele care folosesc `useSession` să nu se redeseneze la fiecare randare.
   */
  const value = useMemo(() => {
    const activeCamin = activeCaminFor(user, actingCamin);
    return {
      status,
      error,
      notice,
      clearNotice: sessionStore.clearNotice,
      user,
      activeCamin,
      isAuthenticated: Boolean(user),
      isApproved: user?.enabled === true,
      isAdmin: isAdminRole(user),
      isSuperAdmin: isSuperAdmin(user),
      isActing: isSuperAdmin(user) && Boolean(actingCamin),
      retry,
      login,
      register,
      logout,
      updateProfile,
      changeCamin,
      applyServerUser,
      handleAccountDeleted,
      handleSelfDeleted,
      exitActing,
    };
  }, [status, error, notice, user, actingCamin, retry, login, register, logout, updateProfile, changeCamin, applyServerUser, handleAccountDeleted, handleSelfDeleted, exitActing]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/**
 * Hook-ul prin care orice componentă citește sesiunea.
 *
 * @returns {{
 *   status: 'loading' | 'ready' | 'error',
 *   error: string | null,
 *   notice: string | null,
 *   clearNotice: () => void,
 *   user: object | null,
 *   activeCamin: string | null,
 *   isAuthenticated: boolean,
 *   isApproved: boolean,
 *   isAdmin: boolean,
 *   isSuperAdmin: boolean,
 *   isActing: boolean,
 *   retry: () => Promise<void>,
 *   login: (email: string, password: string) => Promise<object>,
 *   register: (data: object) => Promise<object>,
 *   logout: () => Promise<void>,
 *   updateProfile: (changes: object) => Promise<object>,
 *   changeCamin: (data: { camin: string, room: string }) => Promise<object>,
 *   applyServerUser: (raw: object) => void,
 *   handleAccountDeleted: () => void,
 *   handleSelfDeleted: () => void,
 *   exitActing: () => void,
 * }}
 * @throws {Error} Dacă e folosit în afara `<SessionProvider>` (greșeală de programare).
 *
 * @example
 * const { user, isAdmin, logout } = useSession();
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>.');
  return ctx;
}
