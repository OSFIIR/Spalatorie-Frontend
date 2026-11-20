/**
 * @fileoverview Serviciul de autentificare: cine sunt, login, înregistrare, logout, profil.
 *
 * CUM FUNCȚIONEAZĂ AUTENTIFICAREA
 * La login, serverul verifică parola și trimite înapoi un cookie `access_token` (un JWT).
 * Cookie-ul e `httpOnly`: browserul îl trimite automat la fiecare cerere, dar JavaScript-ul nostru
 * nu-l poate citi. Așa, un script rău-intenționat injectat în pagină nu poate fura sesiunea.
 * Noi nu ținem nicio parolă sau token: doar întrebăm `GET /auth/me` cine e logat.
 */
import { http } from './client';
import { joinName, toUser } from '@/models/userModel';
import { normalizeEmail } from '@/utils/apiFormat';

export const authApi = {
  /**
   * Întreabă serverul cine e logat, pe baza cookie-ului.
   *
   * @returns {Promise<object | null>} Userul sau `null` dacă nu e nimeni logat.
   * @throws {ApiError} Doar la probleme de rețea/server (nu când pur și simplu nu ești logat).
   */
  async me() {
    try {
      return toUser(await http.get('/auth/me'));
    } catch (error) {
      if (error?.status === 401 || error?.status === 403 || error?.code === 'NonExistentUser') return null;
      throw error;
    }
  },

  /**
   * @param {string} email
   * @param {string} password
   * @returns {Promise<object | null>} Userul logat.
   */
  async login(email, password) {
    const body = await http.post('/auth/login', { email: normalizeEmail(email), password });
    return toUser(body?.user);
  },

  /**
   * Creează contul și apoi face login automat.
   *
   * @param {{ lastName: string, firstName: string, email: string, phone: string, room: string,
   *   password: string, camin: string, accepted: boolean }} data
   * @returns {Promise<object | null>}
   */
  async register({ lastName, firstName, email, phone, room, password, camin, accepted }) {
    await http.post('/auth/register', {
      email: normalizeEmail(email),
      numeComplet: joinName(lastName, firstName),
      camera: room,
      numarTelefon: phone,
      password,
      accepted: accepted === true,
      camin,
    });
    return authApi.login(email, password);
  },

  /**
   * Modifică datele de profil ale userului logat.
   *
   * @param {string} currentEmail Emailul userului logat (backendul îl folosește ca identificator).
   * @param {{ lastName: string, firstName: string, phone: string, room: string }} changes
   * @returns {Promise<object | null>} Userul actualizat.
   */
  async updateProfile(currentEmail, { lastName, firstName, phone, room }) {
    return toUser(await http.put('/auth/update', {
      email: currentEmail,
      numeComplet: joinName(lastName, firstName),
      numarTelefon: phone,
      camera: room,
    }));
  },

  /**
   * Mută userul logat în alt cămin. Contul redevine neaprobat până îl aprobă adminul noului cămin.
   *
   * @param {string} currentEmail
   * @param {{ camin: string, room: string }} target
   * @returns {Promise<object | null>}
   */
  async changeCamin(currentEmail, { camin, room }) {
    return toUser(await http.put('/auth/update', { email: currentEmail, camin, camera: room }));
  },

  /** Serverul invalidează tokenul și șterge cookie-ul. */
  logout() {
    return http.post('/auth/logout');
  },
};
