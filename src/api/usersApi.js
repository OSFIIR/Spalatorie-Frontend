/**
 * @fileoverview Serviciul pentru administrarea utilizatorilor unui cămin (doar admini).
 *
 * Toate modificările (aprobare, rol, mutare) folosesc același endpoint, `PUT /auth/update`,
 * cu emailul userului vizat și doar câmpul schimbat. Backendul verifică dacă adminul are voie
 * (ex. un admin nu poate modifica un super admin sau un student din alt cămin).
 */
import { http } from './client';
import { ApiError } from './errors';
import { subscribe, invalidate } from '@/live/cache';
import { cacheKeys, isBookingsKey } from '@/live/keys';
import { requireActiveCamin } from '@/context/sessionStore';
import { normalizeEmail } from '@/utils/apiFormat';

/** Interfața folosește `admin`/`user`, backendul `ADMIN`/`USER`. */
const ROLE_TO_API = { admin: 'ADMIN', user: 'USER' };

/**
 * @typedef {object} AdminUser
 * @property {string} id
 * @property {string} name
 * @property {string} email
 * @property {string} room
 * @property {string} phone
 * @property {string} camin
 * @property {'user' | 'admin' | 'super_admin'} role
 * @property {boolean} approved
 */

/**
 * @param {object} u `UserResponse` de la server.
 * @returns {AdminUser}
 */
const toAdminUser = (u) => ({
  id: String(u.id),
  name: String(u.numeComplet ?? ''),
  email: String(u.email ?? ''),
  room: String(u.camera ?? ''),
  phone: String(u.numarTelefon ?? ''),
  camin: String(u.camin ?? ''),
  role: String(u.role ?? 'USER').toLowerCase(),
  approved: u.enabled === true,
});

/**
 * Trimite modificarea și reîncarcă lista de useri și programările
 * (numele sau camera unui student apar și pe rezervările lui).
 *
 * @param {{ email: string } & Record<string, unknown>} body
 */
const updateUser = async (body) => {
  if (!body.email) throw new ApiError(422, 'INVALID_REQUEST');
  const camin = requireActiveCamin();
  const affectsCamin = isBookingsKey(camin);
  try {
    return await http.put('/auth/update', body);
  } finally {
    await invalidate((key) => key === cacheKeys.users(camin) || affectsCamin(key));
  }
};

export const usersApi = {
  /**
   * Abonare la utilizatorii căminului activ (se actualizează live pe topic-ul `admin`).
   *
   * @param {(users: AdminUser[]) => void} onData
   * @param {(error: unknown) => void} [onError]
   * @returns {() => void}
   */
  subscribeAll(onData, onError) {
    const camin = requireActiveCamin();
    return subscribe(
      cacheKeys.users(camin),
      async () => {
        const list = await http.get(`/auth/${encodeURIComponent(camin)}/users`);
        return Array.isArray(list) ? list : [];
      },
      (list) => onData(list.map(toAdminUser)),
      onError
    );
  },

  /**
   * Aprobă sau dezaprobă un cont.
   *
   * @param {string} email
   * @param {boolean} approved
   */
  async setApproved(email, approved) {
    if (typeof approved !== 'boolean') throw new ApiError(422, 'INVALID_REQUEST');
    return updateUser({ email: normalizeEmail(email), enabled: approved });
  },

  /**
   * Schimbă rolul.
   *
   * @param {string} email
   * @param {'admin' | 'user'} role
   */
  async setRole(email, role) {
    const next = ROLE_TO_API[role];
    if (!next) throw new ApiError(422, 'INVALID_REQUEST');
    return updateUser({ email: normalizeEmail(email), role: next });
  },

  /**
   * Șterge definitiv un utilizator, împreună cu toate programările lui.
   *
   * Backendul permite asta doar adminilor (pentru căminul lor) și super adminului, nu lasă pe nimeni
   * să se șteargă singur, să șteargă un super admin sau ultimul admin al unui cămin. Sloturile eliberate
   * și dispariția userului din listă ajung la ceilalți live, pe WebSocket.
   *
   * @param {string} userId
   * @returns {Promise<boolean>}
   */
  async remove(userId) {
    if (!userId) throw new ApiError(422, 'INVALID_REQUEST');
    const camin = requireActiveCamin();
    const affectsCamin = isBookingsKey(camin);
    try {
      return await http.delete(`/auth/${encodeURIComponent(userId)}`);
    } finally {
      await invalidate((key) => key === cacheKeys.users(camin) || affectsCamin(key));
    }
  },

  /**
   * Mută un student în alt cămin și/sau altă cameră.
   *
   * @param {string} email
   * @param {{ camin?: string, camera?: string }} target
   */
  async move(email, { camin, camera }) {
    const body = { email: normalizeEmail(email) };
    if (camin) body.camin = camin;
    if (camera) body.camera = String(camera).trim();
    if (!body.camin && !body.camera) throw new ApiError(422, 'INVALID_REQUEST');
    return updateUser(body);
  },
};
