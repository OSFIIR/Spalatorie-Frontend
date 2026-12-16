import AXIOS, { send } from '@rares/utils/Axios_config';

const toAdminUser = (u) => ({
  id: String(u.id),
  name: u.numeComplet || '',
  email: u.email || '',
  room: u.camera || '',
  phone: u.numarTelefon || '',
  camin: u.camin || '',
  role: (u.role || 'USER').toLowerCase(),
  approved: u.enabled === true,
});

const updateUser = (body) => send(AXIOS.put('/auth/update', body));

export const usersApi = {
  async getAll(camin) {
    const list = (await send(AXIOS.get(`/auth/${camin}/users`))) || [];
    return list.map(toAdminUser);
  },

  setApproved(email, approved) {
    return updateUser({ email, enabled: approved });
  },

  setRole(email, role) {
    return updateUser({ email, role: role.toUpperCase() });
  },

  move(email, { camin, camera }) {
    return updateUser({ email, camin, camera: camera?.trim() });
  },

  remove(userId) {
    return send(AXIOS.delete(`/auth/${userId}`));
  },

  unapproveAll(camin) {
    return send(AXIOS.post(`/camin/${encodeURIComponent(camin)}/unapprove-all`));
  },
};
