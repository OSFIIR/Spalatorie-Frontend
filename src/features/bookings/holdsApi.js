import { isSameDay, startOfDay } from 'date-fns';
import { http } from '@/core/http/client';
import { features } from '@/core/features';
import { subscribe } from '@/core/live/cache';
import { cacheKeys } from '@/core/live/keys';
import { getActiveCamin, getCurrentUserId, requireActiveCamin } from '@/core/session/sessionStore';
import { atMinutes, parseApiDate, timeToMinutes, toApiDate, toApiRange } from '@/shared/utils/apiFormat';

const emptySubscription = (onData) => {
  queueMicrotask(() => onData([]));
  return () => {};
};

const holdBody = (caminName, machineId, day, ranges) => ({
  caminName,
  machine: String(machineId),
  data: toApiDate(day),
  intervale: (ranges ?? []).map(toApiRange),
});

const toHeldRanges = (holds, machineId, day) => {
  const uid = String(getCurrentUserId());
  return holds
    .filter((h) => String(h.userId) !== uid && String(h.machine) === String(machineId))
    .filter((h) => isSameDay(parseApiDate(h.data), day))
    .flatMap((h) => (h.intervale ?? []).map((iv) => ({
      userId: String(h.userId),
      name: String(h.numeComplet ?? ''),
      start: atMinutes(day, timeToMinutes(iv.startTime)),
      end: atMinutes(day, timeToMinutes(iv.endTime)),
    })));
};

export const holdsApi = {
  subscribeMachine(machineId, day, onData, onError) {
    if (!features.holds) return emptySubscription(onData);
    const camin = requireActiveCamin();
    const dayStart = startOfDay(day);
    return subscribe(
      cacheKeys.holds(camin),
      async () => {
        const list = await http.get(`/programari/${encodeURIComponent(camin)}/hold`);
        return Array.isArray(list) ? list : [];
      },
      (list) => onData(toHeldRanges(list, machineId, dayStart)),
      onError
    );
  },

  async set(machineId, day, ranges) {
    if (!features.holds) return null;
    return http.put('/programari/hold', holdBody(requireActiveCamin(), machineId, day, ranges));
  },

  releaseOnUnload(machineId, day) {
    const caminName = getActiveCamin();
    if (!features.holds || !caminName) return;
    http.put('/programari/hold', holdBody(caminName, machineId, day, []), { keepalive: true }).catch(() => {});
  },
};
