/**
 * @fileoverview Autentificarea în panoul de super admin.
 *
 * Panoul e pentru două roluri:
 * - `SUPER_ADMIN`: vede tot;
 * - `GIVEN_SUPER_ADMIN` (un admin căruia super adminul i-a dat drepturi în plus): vede doar pop-up-urile,
 *   le poate adăuga și le poate edita pe ale lui, dar nu le poate șterge (vezi `App.jsx` și `PopupsPage.jsx`).
 *   Serverul face aceleași verificări, deci ascunderea butoanelor aici e doar pentru confort.
 *
 * Dacă cineva cu alt rol e logat (același cookie ca în aplicația principală), `me()` întoarce `null` și se
 * cere login. Dacă cineva se loghează aici cu un cont care nu are voie, îl delogăm imediat și afișăm eroarea.
 */
import { ApiError, http } from './client';

/**
 * @param {{ role?: string } | null} user
 * @returns {boolean} `true` doar pentru super adminul „adevărat”, care vede tot panoul.
 */
export const isFullSuperAdmin = (user) => user?.role === 'SUPER_ADMIN';

/**
 * @param {{ role?: string } | null} user
 * @returns {boolean} `true` dacă userul are voie în panou (super admin sau super admin acordat).
 */
const canUsePanel = (user) => isFullSuperAdmin(user) || user?.role === 'GIVEN_SUPER_ADMIN';

/** Versiunile vechi țineau userul în `localStorage`; îl ștergem din browserele care îl mai au. */
const purgeLegacyStorage = () => {
  try {
    localStorage.removeItem('spalatorie.superadmin.user');
  } catch {
    return;
  }
};

purgeLegacyStorage();

export const authApi = {
  /**
   * Cine e logat (pe baza cookie-ului).
   *
   * @returns {Promise<object | null>} Userul logat (super admin sau super admin acordat) sau `null`.
   */
  async me() {
    try {
      const user = await http.get('/auth/me');
      return canUsePanel(user) ? user : null;
    } catch (error) {
      if (error.status === 401 || error.status === 403) return null;
      throw error;
    }
  },

  /**
   * @param {string} email
   * @param {string} password
   * @returns {Promise<object>} Super adminul logat.
   * @throws {ApiError} `NotSuperAdmin` dacă contul are alt rol.
   */
  async login(email, password) {
    const body = await http.post('/auth/login', { email: email.trim().toLowerCase(), password });
    const user = body?.user ?? null;
    if (!canUsePanel(user)) {
      await authApi.logout();
      throw new ApiError(403, 'NotSuperAdmin');
    }
    return user;
  },

  /** Delogare. Erorile sunt ignorate: oricum golim sesiunea local. */
  logout() {
    return http.post('/auth/logout').catch(() => null);
  },
};
