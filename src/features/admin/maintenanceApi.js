import { http } from '@/core/http/client';
import { ApiError } from '@/core/http/errors';
import { invalidate } from '@/core/live/cache';
import { isBookingsKey } from '@/core/live/keys';
import { requireActiveCamin } from '@/core/session/sessionStore';
import { isIsoDate, isoToApiDate, minutesToTime } from '@/shared/utils/apiFormat';

const emptySubscription = (onData) => {
  queueMicrotask(() => onData([]));
  return () => {};
};

const isValid = ({ machines, startDate, endDate, startMinutes, endMinutes, reason }) =>
  machines.length > 0
  && isIsoDate(startDate)
  && isIsoDate(endDate)
  && endDate >= startDate
  && startMinutes < endMinutes
  && reason.length >= 6
  && reason.length <= 500;

export const maintenanceApi = {
  subscribeAll: emptySubscription,

  subscribeMachine(machineId, onData) {
    return emptySubscription(onData);
  },

  async create({ machineIds, startDate, endDate, startMinutes, endMinutes, motiv, sendEmail }) {
    const input = {
      machines: Array.isArray(machineIds) ? machineIds.map(String) : [],
      startDate,
      endDate,
      startMinutes,
      endMinutes,
      reason: String(motiv ?? '').trim(),
    };
    if (!isValid(input)) throw new ApiError(422, 'INVALID_REQUEST');

    const caminName = requireActiveCamin();
    try {
      return await http.post('/mentenante/', {
        caminName,
        machines: input.machines,
        interval: { dateStart: isoToApiDate(startDate), dateEnd: isoToApiDate(endDate) },
        program: { startTime: minutesToTime(startMinutes), endTime: minutesToTime(endMinutes) },
        motiv: input.reason,
        sendEmail: Boolean(sendEmail),
      });
    } finally {
      await invalidate(isBookingsKey(caminName));
    }
  },

  async remove() {
    throw new ApiError(501, 'NOT_SUPPORTED');
  },
};
