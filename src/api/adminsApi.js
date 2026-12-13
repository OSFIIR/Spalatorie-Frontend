/**
 * @fileoverview Adminii căminelor și rolul „super admin acordat” (`GIVEN_SUPER_ADMIN`).
 *
 * CE ÎNSEAMNĂ ROLURILE
 * - `ADMIN`: adminul unui cămin;
 * - `GIVEN_SUPER_ADMIN`: un admin căruia super adminul i-a dat drepturi în plus (de exemplu, să programeze
 *   pop-up-uri). Rămâne în căminul lui.
 * - `SUPER_ADMIN`: tu. Doar `SUPER_ADMIN` poate da sau lua rolul `GIVEN_SUPER_ADMIN` (serverul verifică).
 *
 * DE UNDE VIN DATELE
 * Serverul dă userii unui cămin filtrați după rol: `GET /auth/{camin}/users/{rol}`. Ca să avem toți adminii,
 * cerem lista căminelor și, pentru fiecare, adminii și adminii cu super admin acordat, toate în paralel.
 *
 * SCHIMBAREA ROLULUI
 * Se face cu `PUT /auth/update` și `{ email, role }`, aceeași cerere cu care se editează orice user.
 */
import { caminApi } from './caminApi';
import { http } from './client';

/** Rolurile arătate pe pagina de admini. */
const ROLES_SHOWN = ['ADMIN', 'GIVEN_SUPER_ADMIN'];

export const adminsApi = {
  /**
   * Toți adminii din toate căminele, inclusiv cei cu super admin acordat.
   *
   * @returns {Promise<object[]>} Listă de `UserResponse`: `{ id, email, numeComplet, role, camin, camera, ... }`,
   *   sortată după cămin (P2 înainte de P10), apoi după nume.
   */
  async listAll() {
    const camine = await caminApi.names();
    const perCamin = await Promise.all(
      camine.flatMap((camin) =>
        ROLES_SHOWN.map((role) => http.get(`/auth/${encodeURIComponent(camin)}/users/${role}`)),
      ),
    );
    return perCamin
      .flatMap((list) => (Array.isArray(list) ? list : []))
      .sort(
        (a, b) =>
          a.camin.localeCompare(b.camin, 'ro', { numeric: true }) || a.numeComplet.localeCompare(b.numeComplet, 'ro'),
      );
  },

  /**
   * Dă sau ia rolul de super admin acordat.
   *
   * @param {string} email
   * @param {boolean} given `true` = devine `GIVEN_SUPER_ADMIN`; `false` = redevine `ADMIN`.
   * @returns {Promise<object>} Userul actualizat.
   * @throws {import('./client').ApiError} `LastAdmin` dacă schimbarea ar elimina ultimul admin al căminului.
   */
  setGiven(email, given) {
    return http.put('/auth/update', { email, role: given ? 'GIVEN_SUPER_ADMIN' : 'ADMIN' });
  },
};
