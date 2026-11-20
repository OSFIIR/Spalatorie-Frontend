import { isSameDay, startOfDay } from 'date-fns';
import { http } from '@/core/http/client';
import { ApiError } from '@/core/http/errors';
import { subscribe, invalidate } from '@/core/live/cache';
import { cacheKeys, isBookingsKey } from '@/core/live/keys';
import { getCurrentUserId, requireActiveCamin } from '@/core/session/sessionStore';
import { atMinutes, parseApiDate, timeToMinutes, toApiDate, toApiRange } from '@/shared/utils/apiFormat';

const encode = encodeURIComponent;
const invalid = () => new ApiError(422, 'INVALID_REQUEST');

const toBooking = (p, uid) => {
  const day = parseApiDate(p.data);
  return {
    id: String(p.id),
    machineId: String(p.machine ?? ''),
    start: atMinutes(day, timeToMinutes(p.program?.startTime)),
    end: atMinutes(day, timeToMinutes(p.program?.endTime)),
    status: p.status === 'OK' || p.status == null ? 'active' : 'cancelled',
    cancelReason: String(p.adminMessage ?? ''),
    userName: String(p.numeComplet ?? ''),
    room: String(p.camera ?? ''),
    phone: String(p.numarTelefon ?? ''),
    userId: String(p.userId ?? ''),
    mine: uid != null && String(p.userId) === String(uid),
  };
};

const fetchUpcoming = async (camin, from) => {
  try {
    const list = await http.get(`/programari/${encode(camin)}?data=${encode(toApiDate(from))}`);
    return Array.isArray(list) ? list : [];
  } catch (error) {
    if (error?.code === 'InvalidDate') return [];
    throw error;
  }
};

const subscribeUpcoming = (filter, onData, onError) => {
  const camin = requireActiveCamin();
  const today = startOfDay(new Date());
  return subscribe(
    cacheKeys.upcoming(camin, toApiDate(today)),
    () => fetchUpcoming(camin, today),
    (list) => onData(list.map((p) => toBooking(p, getCurrentUserId())).filter(filter)),
    onError
  );
};

const subscribeDay = (date, onData, onError) => {
  const day = startOfDay(date);
  return subscribeUpcoming((b) => isSameDay(b.start, day), onData, onError);
};

const withBookingsRefresh = async (camin, action) => {
  try {
    return await action();
  } finally {
    await invalidate(isBookingsKey(camin));
  }
};

const deleteBooking = async (id) => {
  if (!id) throw invalid();
  const camin = requireActiveCamin();
  return withBookingsRefresh(camin, () => http.delete(`/programari/${encode(id)}`));
};

const isValidRange = ({ start, end }) => start instanceof Date && end instanceof Date && start < end;

export const bookingsApi = {
  subscribeDay,

  subscribeMachineBookings(machineId, date, onData, onError) {
    return subscribeDay(date, (list) => onData(list.filter((b) => b.machineId === String(machineId))), onError);
  },

  subscribeMyBookings(onData, onError) {
    const camin = requireActiveCamin();
    return subscribe(
      cacheKeys.myBookings(camin),
      async () => {
        const list = await http.get(`/programari/${encode(camin)}/me`);
        return Array.isArray(list) ? list : [];
      },
      (list) => onData(list.map((p) => ({ ...toBooking(p, getCurrentUserId()), mine: true }))),
      onError
    );
  },

  subscribeAll(onData, onError) {
    return subscribeUpcoming(() => true, onData, onError);
  },

  async create(machineId, ranges) {
    if (!machineId || !Array.isArray(ranges) || ranges.length === 0 || !ranges.every(isValidRange)) {
      throw invalid();
    }
    const caminName = requireActiveCamin();
    return withBookingsRefresh(caminName, async () => {
      for (const range of ranges) {
        await http.post('/programari/', {
          caminName,
          machine: String(machineId),
          data: toApiDate(range.start),
          program: toApiRange(range),
        });
      }
    });
  },

  cancel: deleteBooking,

  remove: deleteBooking,

  async adminCancel(id, reason) {
    const message = String(reason ?? '').trim();
    if (!id || message.length < 6 || message.length > 500) throw invalid();
    const camin = requireActiveCamin();
    return withBookingsRefresh(camin, () =>
      http.put('/programari/', { id, status: 'CANCEL', adminMessage: message })
    );
  },

  async release() {
    throw new ApiError(501, 'NOT_SUPPORTED');
  },
};
