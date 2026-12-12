/**
 * @fileoverview Sesiunea panoului (cine e logat), pusă la dispoziția tuturor componentelor prin Context.
 *
 * La pornire întrebăm serverul `GET /auth/me`. Nimic nu e ținut în `localStorage`: identitatea vine
 * doar din cookie-ul httpOnly, pe care JavaScript nu-l poate citi.
 * Stările: `loading` (întrebăm), `ready` (știm: `user` sau `null`), `error` (serverul nu răspunde).
 *
 * Tot aici stă și `toast`-ul (mesajul scurt din colțul ecranului), ca să nu se piardă când pagina de
 * login e redesenată.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onUnauthorized } from '@/api/client';
import { authApi } from '@/api/authApi';

const SessionContext = createContext(null);

/** Cât stă un toast pe ecran (ms). */
const TOAST_MS = 5000;

/**
 * @param {{ children: import('react').ReactNode }} props
 */
export function SessionProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null, error: null });
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  /**
   * Fiecare schimbare de sesiune primește un număr. Un răspuns `/auth/me` pornit înainte de un login
   * sau logout e „vechi” și e ignorat, ca să nu suprascrie userul abia logat.
   */
  const version = useRef(0);

  /** @param {string} message @param {'error' | 'info'} [type] */
  const showToast = useCallback((message, type = 'error') => {
    clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, type });
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  const dismissToast = useCallback(() => {
    clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  /** Întreabă serverul cine e logat. `current` vine de la cel care a pornit cererea. */
  const check = useCallback(async (current) => {
    try {
      const user = await authApi.me();
      if (current === version.current) setState({ status: 'ready', user, error: null });
    } catch (error) {
      if (current === version.current) setState({ status: 'error', user: null, error: error.message });
    }
  }, []);

  /** „Încearcă din nou” după ce serverul nu a răspuns. */
  const refresh = useCallback(() => {
    setState({ status: 'loading', user: null, error: null });
    return check(++version.current);
  }, [check]);

  useEffect(() => {
    check(++version.current);
  }, [check]);

  // O cerere obișnuită a primit 401/403: cookie-ul nu mai e valid. Nu mai întrebăm `/auth/me`
  // (ar da tot 403); trecem direct la login și spunem de ce.
  useEffect(
    () =>
      onUnauthorized(() => {
        version.current++;
        setState((prev) => {
          if (prev.user) showToast('Sesiunea a expirat. Autentifică-te din nou.');
          return { status: 'ready', user: null, error: null };
        });
      }),
    [showToast],
  );

  /** Login; aruncă eroare dacă datele sunt greșite sau contul nu are acces la panou. */
  const login = useCallback(
    async (email, password) => {
      const current = ++version.current;
      try {
        const user = await authApi.login(email, password);
        if (current === version.current) setState({ status: 'ready', user, error: null });
      } catch (error) {
        showToast(error.message);
        throw error;
      }
    },
    [showToast],
  );

  /** Logout. Atenție: cookie-ul e comun, deci te deloghează și din aplicația principală. */
  const logout = useCallback(async () => {
    version.current++;
    await authApi.logout();
    setState({ status: 'ready', user: null, error: null });
  }, []);

  const value = useMemo(
    () => ({ ...state, login, logout, retry: refresh, toast, showToast, dismissToast }),
    [state, login, logout, refresh, toast, showToast, dismissToast],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/**
 * @returns {{
 *   status: 'loading' | 'ready' | 'error',
 *   user: object | null,
 *   error: string | null,
 *   login: (email: string, password: string) => Promise<void>,
 *   logout: () => Promise<void>,
 *   retry: () => Promise<void>,
 *   toast: { id: number, message: string, type: 'error' | 'info' } | null,
 *   showToast: (message: string, type?: 'error' | 'info') => void,
 *   dismissToast: () => void,
 * }}
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>.');
  return ctx;
}
