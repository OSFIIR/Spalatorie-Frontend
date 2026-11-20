import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { onUnauthorized } from '@/core/http/client';
import { clearAll } from '@/core/live/cache';
import { logError } from '@/core/logger';
import { activeCaminFor, isSuperAdmin, sessionStore } from '@/core/session/sessionStore';
import { authApi } from './authApi';
import { isAdminRole, toUser } from './userModel';

const SessionContext = createContext(null);

const commitUser = (next) => {
  const { user: previous, actingCamin } = sessionStore.getSnapshot();
  const identityChanged = previous?.id !== next?.id;
  const caminChanged = activeCaminFor(previous, actingCamin) !== activeCaminFor(next, actingCamin);
  if (!next || identityChanged || caminChanged) clearAll();
  sessionStore.setUser(next);
  return next;
};

const loadSession = async () => {
  try {
    commitUser(await authApi.me());
  } catch (error) {
    logError('session:me', error);
    sessionStore.setError('Nu s-a putut contacta serverul. Verifică conexiunea.');
  }
};

export function SessionProvider({ children }) {
  const { status, user, error, actingCamin } = useSyncExternalStore(sessionStore.subscribe, sessionStore.getSnapshot);

  useEffect(() => {
    loadSession();
  }, []);

  useEffect(() => onUnauthorized(() => {
    if (sessionStore.getSnapshot().user) loadSession();
  }), []);

  const retry = useCallback(() => {
    sessionStore.setLoading();
    return loadSession();
  }, []);

  const login = useCallback(async (email, password) => commitUser(await authApi.login(email, password)), []);

  const register = useCallback(async (data) => commitUser(await authApi.register(data)), []);

  const updateProfile = useCallback(
    async (changes) => commitUser(await authApi.updateProfile(sessionStore.getSnapshot().user?.email, changes)),
    []
  );

  const changeCamin = useCallback(
    async (data) => commitUser(await authApi.changeCamin(sessionStore.getSnapshot().user?.email, data)),
    []
  );

  const applyServerUser = useCallback((raw) => {
    const next = toUser(raw);
    if (next) commitUser(next);
  }, []);

  const exitActing = useCallback(() => {
    clearAll();
    sessionStore.setActingCamin(null);
  }, []);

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

  const value = useMemo(() => {
    const activeCamin = activeCaminFor(user, actingCamin);
    return {
      status,
      error,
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
      exitActing,
    };
  }, [status, error, user, actingCamin, retry, login, register, logout, updateProfile, changeCamin, applyServerUser, exitActing]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside <SessionProvider>.');
  return ctx;
}
