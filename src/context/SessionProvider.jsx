/**
 * @fileoverview Sesiunea panoului (cine e logat), pusă la dispoziția tuturor componentelor prin Context.
 *
 * La pornire întrebăm serverul `GET /auth/me`. Nimic nu e ținut în `localStorage`: identitatea vine
 * doar din cookie-ul httpOnly, pe care JavaScript nu-l poate citi.
 * Stările: `loading` (întrebăm), `ready` (știm: `user` sau `null`), `error` (serverul nu răspunde).
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onUnauthorized } from '@/api/client';
import { authApi } from '@/api/authApi';

const SessionContext = createContext(null);

/**
 * @param {{ children: import('react').ReactNode }} props
 */
export function SessionProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null, error: null });

  /** Întreabă din nou serverul cine e logat (după o eroare sau un 401). */
  const refresh = useCallback(async () => {
    try {
      const user = await authApi.me();
      setState({ status: 'ready', user, error: null });
    } catch (error) {
      setState({ status: 'error', user: null, error: error.message });
    }
  }, []);

  useEffect(() => {
    let active = true;
    authApi.me()
      .then((user) => active && setState({ status: 'ready', user, error: null }))
      .catch((error) => active && setState({ status: 'error', user: null, error: error.message }));
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => onUnauthorized(refresh), [refresh]);

  /** Login; aruncă eroare dacă datele sunt greșite sau contul nu e super admin. */
  const login = useCallback(async (email, password) => {
    const user = await authApi.login(email, password);
    setState({ status: 'ready', user, error: null });
  }, []);

  /** Logout. Atenție: cookie-ul e comun, deci te deloghează și din aplicația principală. */
  const logout = useCallback(async () => {
    await authApi.logout();
    setState({ status: 'ready', user: null, error: null });
  }, []);

  const value = useMemo(() => ({ ...state, login, logout, retry: refresh }), [state, login, logout, refresh]);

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
 * }}
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>.');
  return ctx;
}
