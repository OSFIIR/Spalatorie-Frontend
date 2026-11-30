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

  /**
   * Schimbă parola userului logat.
   *
   * Folosește același endpoint ca profilul (`PUT /auth/update`), dar trimite DOAR emailul (ca să știe serverul
   * al cui cont e) și parola nouă. Câmpurile lipsă rămân neschimbate, iar schimbarea parolei NU cere
   * reaprobarea contului de către admin. Serverul acceptă parola doar pentru propriul cont: un admin nu poate
   * schimba parola altcuiva.
   *
   * @param {string} currentEmail Emailul userului logat.
   * @param {string} password Parola nouă, 8–72 de caractere.
   * @returns {Promise<object | null>} Userul (neschimbat în afară de parolă, care nu e trimisă înapoi).
   */
  async changePassword(currentEmail, password) {
    return toUser(await http.put('/auth/update', { email: currentEmail, password }));
  },

  /**
   * Exportă profilul și programările userului logat.
   *
   * @returns {Promise<{ exportDate: string, profil: object, programari: object[] }>}
   */
  exportMyData() {
    return http.get('/auth/me/export');
  },

  /**
   * Șterge definitiv contul și datele asociate după confirmarea adresei de email.
   *
   * @param {string} confirmEmail Emailul introdus de user, trimis exact cum a fost scris.
   * @returns {Promise<boolean>}
   */
  deleteMyData(confirmEmail) {
    return http.post('/auth/me/delete', { confirmEmail });
  },

  /** Serverul invalidează tokenul și șterge cookie-ul. */
  logout() {
    return http.post('/auth/logout');
  },

  /**
   * Cere un link de resetare a parolei pe email.
   *
   * Serverul răspunde MEREU „OK”, chiar dacă emailul nu are cont. Așa nimeni nu poate afla, încercând
   * adrese la rând, cine are cont în aplicație. De aceea pagina afișează un mesaj neutru
   * („Dacă există un cont…”), nu „Ți-am trimis emailul”.
   *
   * @param {string} email
   * @returns {Promise<boolean>}
   * @throws {ApiError} `TooManyRequests` dacă s-au cerut prea multe linkuri de pe același calculator.
   */
  forgotPassword(email) {
    return http.post('/auth/forgot-password', { email: normalizeEmail(email) });
  },

  /**
   * Salvează parola nouă, folosind tokenul din linkul primit pe email.
   *
   * După succes, serverul închide toate sesiunile vechi ale contului (pe orice dispozitiv),
   * deci userul trebuie să se logheze din nou, cu parola nouă.
   *
   * @param {string} token Tokenul din link (`?token=...`).
   * @param {string} password Parola nouă, 8–72 de caractere.
   * @returns {Promise<boolean>}
   * @throws {ApiError} `ResetPasswordPastValidation` dacă linkul a expirat sau a fost deja folosit.
   */
  resetPassword(token, password) {
    return http.post('/auth/reset-password', { token, password });
  },
};
