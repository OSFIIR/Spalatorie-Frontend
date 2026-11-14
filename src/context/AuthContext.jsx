import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  getSession,
  login as loginRequest,
  register as registerRequest,
  updateProfile as updateProfileRequest,
  logout as logoutRequest,
} from '../api/authService';
import { setSessionUser } from '../api/session';
import { logError } from '../utils/logger';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, loading: true, error: null });

  useEffect(() => {
    let cancelled = false;

    // CE SE CERE DE LA BACKEND:
    // - Profilul utilizatorului autentificat (id, nume, prenume, email, telefon, cameră, roluri) prin getSession()
    // CE SE TRIMITE CĂTRE BACKEND:
    // - Credențialele / cookie-ul de sesiune
    getSession()
      .then((user) => {
        if (cancelled) return;
        setSessionUser(user);
        setState({ user, loading: false, error: null });
      })
      .catch((error) => {
        logError('auth:session', error);
        if (cancelled) return;
        setSessionUser(null);
        setState({ user: null, loading: false, error: 'Nu am putut verifica sesiunea. Încearcă din nou.' });
      });

    return () => { cancelled = true; };
  }, []);

  const startSession = useCallback((user) => {
    setSessionUser(user);
    setState({ user, loading: false, error: null });
    return user;
  }, []);

  // Erorile (ex: 401 parolă greșită, 409 email existent) ajung la pagina care a apelat.
  const login = useCallback(
    async (email, password) => startSession(await loginRequest(email, password)),
    [startSession]
  );

  const register = useCallback(
    async (data) => startSession(await registerRequest(data)),
    [startSession]
  );

  const updateProfile = useCallback(
    async (changes) => startSession(await updateProfileRequest(changes)),
    [startSession]
  );

  const logout = useCallback(async () => {
    try {
      // CE SE TRIMITE CĂTRE BACKEND:
      // - Cerere de deconectare / invalidare sesiune
      // CE SE CERE DE LA BACKEND:
      // - Confirmarea deconectării
      await logoutRequest();
    } catch (error) {
      logError('auth:logout', error);
    } finally {
      setSessionUser(null);
      setState({ user: null, loading: false, error: null });
    }
  }, []);

  const value = useMemo(
    () => ({
      user: state.user,
      loading: state.loading,
      error: state.error,
      isAdmin: Array.isArray(state.user?.roles) && state.user.roles.includes('ADMIN'),
      login,
      register,
      updateProfile,
      logout,
    }),
    [state, login, register, updateProfile, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth trebuie folosit în interiorul <AuthProvider>.');
  return ctx;
}
