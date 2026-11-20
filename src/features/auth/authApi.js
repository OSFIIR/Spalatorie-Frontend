import { http } from '@/core/http/client';
import { joinName, toUser } from './userModel';
import { normalizeEmail } from '@/shared/utils/apiFormat';

export const authApi = {
  async me() {
    try {
      return toUser(await http.get('/auth/me'));
    } catch (error) {
      if (error?.status === 401 || error?.status === 403 || error?.code === 'NonExistentUser') return null;
      throw error;
    }
  },

  async login(email, password) {
    const body = await http.post('/auth/login', { email: normalizeEmail(email), password });
    return toUser(body?.user);
  },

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

  async updateProfile(currentEmail, { lastName, firstName, phone, room }) {
    return toUser(await http.put('/auth/update', {
      email: currentEmail,
      numeComplet: joinName(lastName, firstName),
      numarTelefon: phone,
      camera: room,
    }));
  },

  async changeCamin(currentEmail, { camin, room }) {
    return toUser(await http.put('/auth/update', { email: currentEmail, camin, camera: room }));
  },

  logout() {
    return http.post('/auth/logout');
  },
};
