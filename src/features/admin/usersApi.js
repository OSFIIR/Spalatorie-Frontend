import { http } from '@/core/http/client';
import { ApiError } from '@/core/http/errors';
import { subscribe, invalidate } from '@/core/live/cache';
import { cacheKeys, isBookingsKey } from '@/core/live/keys';
import { requireActiveCamin } from '@/core/session/sessionStore';
import { normalizeEmail } from '@/shared/utils/apiFormat';

const ROLE_TO_API = { admin: 'ADMIN', user: 'USER' };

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

  async setApproved(email, approved) {
    if (typeof approved !== 'boolean') throw new ApiError(422, 'INVALID_REQUEST');
    return updateUser({ email: normalizeEmail(email), enabled: approved });
  },

  async setRole(email, role) {
    const next = ROLE_TO_API[role];
    if (!next) throw new ApiError(422, 'INVALID_REQUEST');
    return updateUser({ email: normalizeEmail(email), role: next });
  },

  async move(email, { camin, camera }) {
    const body = { email: normalizeEmail(email) };
    if (camin) body.camin = camin;
    if (camera) body.camera = String(camera).trim();
    if (!body.camin && !body.camera) throw new ApiError(422, 'INVALID_REQUEST');
    return updateUser(body);
  },
};
