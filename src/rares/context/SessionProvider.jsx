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
 * - acțiuni: `login`, `logout`, `register`, `updateProfile`, `updateEmailing`, `changeCamin`, `exitActing`.
 *
 * FLUXUL LA PORNIRE
 * 1. Aplicația pornește cu `status: 'loading'`.
 * 2. `loadSession` cheamă `GET /auth/me`. Browserul trimite automat cookie-ul `access_token`.
 * 3. Dacă cookie-ul e valid, serverul răspunde cu userul → îl salvăm. Altfel → `user = null` (login).
 * 4. `AppRoutes` vede statusul și arată fie pagina de login, fie aplicația.
 *
 * Starea propriu-zisă stă în `sessionStore.js`; aici doar o legăm de React.
 */
import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { onUnauthorized } from '@rares/utils/Axios_config';
import { logError } from '@rares/utils/logger';
import { activeCaminFor, isSuperAdmin, sessionStore } from './sessionStore';
import { authApi } from '@rares/api/authApi';
import { isAdminRole, toUser } from '@rares/models/userModel';
import { t } from '@rares/i18n/i18n';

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
    sessionStore.setError(t('Nu s-a putut contacta serverul. Verifică conexiunea.'));
  }
};

/** Emailul userului logat, citit direct din store (acțiunile de mai jos au nevoie de el). */
const currentEmail = () => sessionStore.getSnapshot().user?.email;

/**
 * Acțiunile sesiunii (login, logout, profil...).
 *
 * DE CE STAU ÎN AFARA COMPONENTEI?
 * Nu folosesc nimic din interiorul componentei: lucrează doar cu `sessionStore` și cu serverul. Definite aici,
 * sunt create o singură dată, la încărcarea fișierului, deci rămân aceleași funcții la fiecare randare.
 * Așa nu mai avem nevoie de `useCallback` pentru fiecare și nici de o listă lungă de dependențe
 * (o dependență uitată acolo e o greșeală ușor de făcut și greu de găsit).
 */
const actions = {
  /** Ascunde mesajul de pe pagina de login (ex. „Contul tău a fost șters”). */
  clearNotice: sessionStore.clearNotice,

  /** Reîncearcă `/auth/me` după o eroare de rețea. */
  retry() {
    sessionStore.setLoading();
    return loadSession();
  },

  /** Login cu email și parolă. Serverul setează cookie-ul, noi salvăm userul. */
  async login(email, password) {
    return commitUser(await authApi.login(email, password));
  },

  /** Creează cont și loghează imediat userul (contul pornește neaprobat). */
  async register(data) {
    return commitUser(await authApi.register(data));
  },

  /** Modifică numele, telefonul sau camera userului logat. */
  async updateProfile(changes) {
    return commitUser(await authApi.updateProfile(currentEmail(), changes));
  },

  /** Pornește sau oprește primirea emailurilor (știri, anunțuri) pentru userul logat. */
  async updateEmailing(emailing) {
    return commitUser(await authApi.updateEmailing(currentEmail(), emailing));
  },

  async markTutorialSeen() {
    return commitUser(await authApi.markTutorialSeen(currentEmail()));
  },

  /** Mută userul logat în alt cămin (contul redevine neaprobat). */
  async changeCamin(data) {
    return commitUser(await authApi.changeCamin(currentEmail(), data));
  },

  /** Dezactivează propriul cont (doar un admin îl mai poate reactiva). */
  async deactivateAccount() {
    return commitUser(await authApi.deactivateAccount(currentEmail()));
  },

  /** Logout: serverul invalidează cookie-ul; noi golim sesiunea chiar dacă serverul nu răspunde. */
  async logout() {
    try {
      await authApi.logout();
    } catch (logoutError) {
      logError('session:logout', logoutError);
    } finally {
      sessionStore.setActingCamin(null);
      commitUser(null);
    }
  },

  /** Aplică userul trimis de server pe coada live `/user/queue/me` (ex. tocmai a fost aprobat). */
  applyServerUser(raw) {
    const next = toUser(raw);
    if (next) commitUser(next);
  },

  /** Toți locatarii din cămin au fost dezactivați live (adminul a apăsat „Dezactivează toți locatarii”). */
  handleUnapproveAll() {
    const current = sessionStore.getSnapshot().user;
    if (!current || isAdminRole(current)) return;
    commitUser(Object.freeze({ ...current, enabled: false }));
  },

  /**
   * Căminul userului a fost șters de super admin cât timp userul era online (mesaj live).
   *
   * Contul rămâne, dar îl delogăm: tot ce avea deschis (orar, rezervări, panou de admin) ține de un
   * cămin care nu mai există. Pe pagina de login apare mesajul de mai jos. După ce se loghează din nou,
   * aplicația vede că acel cămin nu mai există și îl duce direct la profil, să-și aleagă alt cămin
   * (vezi `useCaminStatus` și `AppShell`).
   *
   * @param {string} [camin] Numele căminului șters, pentru mesaj.
   */
  handleCaminDeleted(camin) {
    authApi.logout().catch(() => {});
    sessionStore.endWithNotice(
      t('Căminul {camin} a fost șters. Contul tău a rămas: loghează-te din nou și alege-ți noul cămin din profil.', {
        camin: camin || sessionStore.getSnapshot().user?.camin || '',
      }),
    );
  },

  /**
   * Contul a fost șters de un admin cât timp userul era online (mesaj live).
   * Cookie-ul nu mai e bun la nimic, dar cerem totuși logout ca serverul să-l șteargă din browser.
   */
  handleAccountDeleted() {
    authApi.logout().catch(() => {});
    sessionStore.endWithNotice(t('Contul tău a fost șters de un administrator.'));
  },

  /** Încheie sesiunea după ce userul și-a șters propriul cont. */
  handleSelfDeleted() {
    sessionStore.endWithNotice(t('Contul și datele asociate au fost șterse.'));
  },

  /** Super adminul iese din căminul ales și revine în căminul lui. */
  exitActing() {
    sessionStore.setActingCamin(null);
  },
};

/**
 * Componenta care pune sesiunea în Context. Se pune o singură dată, în `App.jsx`, în jurul rutelor.
 *
 * `useSyncExternalStore` e hook-ul oficial React pentru a citi date dintr-un store din afara React:
 * îi dăm funcția de abonare și funcția de citire, iar React redesenează când store-ul anunță o schimbare.
 *
 * @param {{ children: import('react').ReactNode }} props
 */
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
    [],
  );

  /**
   * Valoarea pusă în Context: starea din store, acțiunile și câteva informații calculate din user.
   * `useMemo` o recalculează doar când se schimbă starea, ca toate componentele care folosesc
   * `useSession` să nu se redeseneze la fiecare randare. Acțiunile nu apar în dependențe pentru că
   * nu se schimbă niciodată (vezi `actions` mai sus).
   */
  const value = useMemo(() => {
    const { status, error, notice, user, actingCamin } = state;
    return {
      status,
      error,
      notice,
      user,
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
 *   updateEmailing: (emailing: boolean) => Promise<object>,
 *   markTutorialSeen: () => Promise<object>,
 *   changeCamin: (data: { camin: string, room: string }) => Promise<object>,
 *   applyServerUser: (raw: object) => void,
 *   handleAccountDeleted: () => void,
 *   handleCaminDeleted: (camin?: string) => void,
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
