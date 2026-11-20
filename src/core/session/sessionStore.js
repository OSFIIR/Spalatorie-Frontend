import { ApiError } from '@/core/http/errors';

const ACTING_KEY = 'spalatorie.actingCamin';

const readActing = () => {
  try {
    return sessionStorage.getItem(ACTING_KEY) || null;
  } catch {
    return null;
  }
};

const writeActing = (camin) => {
  try {
    if (camin) sessionStorage.setItem(ACTING_KEY, camin);
    else sessionStorage.removeItem(ACTING_KEY);
  } catch {
    return;
  }
};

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

const purgeLegacyStorage = () => {
  try {
    localStorage.removeItem('spalatorie.user');
  } catch {
    return;
  }
};

purgeLegacyStorage();
takeActingFromUrl();

let state = Object.freeze({ status: 'loading', user: null, error: null, actingCamin: readActing() });
const listeners = new Set();

const setState = (patch) => {
  state = Object.freeze({ ...state, ...patch });
  listeners.forEach((listener) => listener());
};

export const isSuperAdmin = (user) => user?.role === 'SUPER_ADMIN';

export const activeCaminFor = (user, actingCamin) => {
  if (!user) return null;
  if (isSuperAdmin(user) && actingCamin) return actingCamin;
  return user.camin || null;
};

export const sessionStore = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  getSnapshot() {
    return state;
  },

  setUser(user) {
    const actingCamin = isSuperAdmin(user) ? state.actingCamin : null;
    if (actingCamin !== state.actingCamin) writeActing(actingCamin);
    setState({ status: 'ready', user: user ?? null, error: null, actingCamin });
  },

  setError(error) {
    setState({ status: 'error', error });
  },

  setLoading() {
    setState({ status: 'loading', error: null });
  },

  setActingCamin(camin) {
    writeActing(camin);
    setState({ actingCamin: camin || null });
  },
};

export const getActiveCamin = () => activeCaminFor(state.user, state.actingCamin);

export const getCurrentUserId = () => state.user?.id ?? null;

export const requireActiveCamin = () => {
  const camin = getActiveCamin();
  if (!camin) throw new ApiError(401, 'UNAUTHENTICATED');
  return camin;
};
