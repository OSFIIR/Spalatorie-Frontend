import { ApiError } from "@/api/errors";

const ACTING_KEY = "spalatorie.actingCamin";

const saveActing = (camin) => {
  if (camin) sessionStorage.setItem(ACTING_KEY, camin);
  else sessionStorage.removeItem(ACTING_KEY);
};

const url = new URL(window.location.href);
const caminFromUrl = url.searchParams.get("camin");
if (caminFromUrl) {
  saveActing(caminFromUrl.trim().toUpperCase());
  url.searchParams.delete("camin");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
}

let state = {
  status: "loading",
  user: null,
  error: null,
  actingCamin: sessionStorage.getItem(ACTING_KEY),
  notice: null,
};

const listeners = new Set();

const setState = (changes) => {
  state = { ...state, ...changes };
  listeners.forEach((fn) => fn());
};

export const isSuperAdmin = (user) => user?.role === "SUPER_ADMIN";

export const activeCaminFor = (user, actingCamin) => {
  if (!user) return null;
  if (isSuperAdmin(user) && actingCamin) return actingCamin;
  return user.camin || null;
};

export const sessionStore = {
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  getSnapshot() {
    return state;
  },

  setUser(user) {
    const actingCamin = isSuperAdmin(user) ? state.actingCamin : null;
    saveActing(actingCamin);
    setState({ status: "ready", user, error: null, actingCamin, notice: user ? null : state.notice });
  },

  setError(error) {
    setState({ status: "error", error });
  },

  setLoading() {
    setState({ status: "loading", error: null });
  },

  endWithNotice(notice) {
    saveActing(null);
    setState({ status: "ready", user: null, error: null, actingCamin: null, notice });
  },

  clearNotice() {
    if (state.notice) setState({ notice: null });
  },

  setActingCamin(camin) {
    saveActing(camin);
    setState({ actingCamin: camin || null });
  },
};

export const getActiveCamin = () => activeCaminFor(state.user, state.actingCamin);

export const getCurrentUserId = () => state.user?.id ?? null;

export const requireActiveCamin = () => {
  const camin = getActiveCamin();
  if (!camin) throw new ApiError(401, "UNAUTHENTICATED");
  return camin;
};
