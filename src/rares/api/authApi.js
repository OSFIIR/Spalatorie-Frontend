import AXIOS, { send } from '@rares/utils/Axios_config';
import { joinName, toUser } from '@rares/models/userModel';

export const authApi = {
  async me() {
    try {
      return toUser(await send(AXIOS.get('/auth/me')));
    } catch (error) {
      if (error.status === 401 || error.status === 403 || error.code === 'NonExistentUser') {
        return null;
      }
      throw error;
    }
  },

  async login(email, password) {
    const body = await send(AXIOS.post('/auth/login', { email: email.trim().toLowerCase(), password }));
    return toUser(body.user);
  },

  /**
   * Creează contul și apoi loghează userul.
   *
   * `emailing` e acordul pentru emailuri (bifa opțională din formular). Îl trimitem mereu, `true` sau
   * `false`, ca serverul să nu fie nevoit să ghicească o valoare implicită.
   */
  async register({ lastName, firstName, email, phone, room, password, camin, accepted, emailing }) {
    await send(
      AXIOS.post('/auth/register', {
        email: email.trim().toLowerCase(),
        numeComplet: joinName(lastName, firstName),
        camera: room,
        numarTelefon: phone,
        password,
        accepted,
        emailing: emailing === true,
        camin,
      }),
    );
    return authApi.login(email, password);
  },

  async updateProfile(currentEmail, { lastName, firstName, phone, room }) {
    const body = await send(
      AXIOS.put('/auth/update', {
        email: currentEmail,
        numeComplet: joinName(lastName, firstName),
        numarTelefon: phone,
        camera: room,
      }),
    );
    return toUser(body);
  },

  /**
   * Pornește sau oprește primirea emailurilor pentru userul logat.
   *
   * @param {string} currentEmail
   * @param {boolean} emailing
   * @returns {Promise<import('@rares/models/userModel').User>} Userul actualizat de server.
   */
  async updateEmailing(currentEmail, emailing) {
    const body = await send(AXIOS.put('/auth/update', { email: currentEmail, emailing }));
    return toUser(body);
  },

  /**
   * Salvează în baza de date că userul nu mai trebuie să vadă tutorialul automat.
   * Câmpul se numește `seenTotorial` pe server (așa e scris în backend), deci îl trimitem cu acest nume.
   * @param {string} currentEmail
   * @returns {Promise<import('@rares/models/userModel').User>} Userul actualizat de server.
   */
  async markTutorialSeen(currentEmail) {
    const body = await send(AXIOS.put('/auth/update', { email: currentEmail, seenTotorial: true }));
    return toUser(body);
  },

  async changeCamin(currentEmail, { camin, room }) {
    const body = await send(AXIOS.put('/auth/update', { email: currentEmail, camin, camera: room }));
    return toUser(body);
  },

  async deactivateAccount(currentEmail) {
    const body = await send(AXIOS.put('/auth/update', { email: currentEmail, enabled: false }));
    return toUser(body);
  },

  logout() {
    return send(AXIOS.post('/auth/logout'));
  },

  async changePassword(currentEmail, password) {
    const body = await send(AXIOS.put('/auth/update', { email: currentEmail, password }));
    return toUser(body);
  },

  exportMyData() {
    return send(AXIOS.get('/auth/me/export'));
  },

  deleteMyData(confirmEmail) {
    return send(AXIOS.post('/auth/me/delete', { confirmEmail }));
  },

  forgotPassword(email) {
    return send(AXIOS.post('/auth/forgot-password', { email: email.trim().toLowerCase() }));
  },

  resetPassword(token, password) {
    return send(AXIOS.post('/auth/reset-password', { token, password }));
  },
};
