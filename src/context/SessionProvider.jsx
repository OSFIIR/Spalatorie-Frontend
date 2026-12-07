import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { onUnauthorized } from "@/utils/Axios_config";
import { activeCaminFor, isSuperAdmin, sessionStore } from "./sessionStore";
import { authApi } from "@/api/authApi";
import { isAdminRole, toUser } from "@/models/userModel";

const SessionContext = createContext(null);

const saveUser = (user) => {
  sessionStore.setUser(user);
  return user;
};

const currentEmail = () => sessionStore.getSnapshot().user?.email;

const loadSession = async () => {
  try {
    saveUser(await authApi.me());
  } catch {
    sessionStore.setError("Nu s-a putut contacta serverul. Verifică conexiunea.");
  }
};

const actions = {
  clearNotice: sessionStore.clearNotice,

  retry() {
    sessionStore.setLoading();
    return loadSession();
  },

  async login(email, password) {
    return saveUser(await authApi.login(email, password));
  },

  async register(data) {
    return saveUser(await authApi.register(data));
  },

  async updateProfile(changes) {
    return saveUser(await authApi.updateProfile(currentEmail(), changes));
  },

  async changeCamin(data) {
    return saveUser(await authApi.changeCamin(currentEmail(), data));
  },

  async logout() {
    await authApi.logout().catch(() => {});
    sessionStore.setActingCamin(null);
    saveUser(null);
  },

  applyServerUser(raw) {
    const user = toUser(raw);
    if (user) saveUser(user);
  },

  handleAccountDeleted() {
    authApi.logout().catch(() => {});
    sessionStore.endWithNotice("Contul tău a fost șters de un administrator.");
  },

  handleSelfDeleted() {
    sessionStore.endWithNotice("Contul și datele asociate au fost șterse.");
  },

  exitActing() {
    sessionStore.setActingCamin(null);
  },
};

export function SessionProvider({ children }) {
  const state = useSyncExternalStore(sessionStore.subscribe, sessionStore.getSnapshot);

  useEffect(() => {
    loadSession();
  }, []);

  useEffect(
    () =>
      onUnauthorized(() => {
        if (sessionStore.getSnapshot().user) loadSession();
      }),
    []
  );

  const value = useMemo(() => {
    const { user, actingCamin } = state;
    return {
      ...state,
      ...actions,
      activeCamin: activeCaminFor(user, actingCamin),
      isAuthenticated: Boolean(user),
      isApproved: user?.enabled === true,
      isAdmin: isAdminRole(user),
      isSuperAdmin: isSuperAdmin(user),
      isActing: isSuperAdmin(user) && Boolean(actingCamin),
    };
  }, [state]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession() {
  return useContext(SessionContext);
}
