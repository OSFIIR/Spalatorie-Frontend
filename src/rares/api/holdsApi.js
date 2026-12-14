import { isSameDay } from 'date-fns';
import AXIOS, { send } from '@rares/utils/Axios_config';
import { getActiveCamin, getCurrentUserId, requireActiveCamin } from '@rares/context/sessionStore';
import { atMinutes, parseApiDate, timeToMinutes, toApiDate, toApiRange } from '@rares/utils/apiFormat';

const holdBody = (caminName, machineId, day, ranges) => ({
  caminName,
  machine: machineId,
  data: toApiDate(day),
  intervale: ranges.map(toApiRange),
});

export const applyHoldChange = (holds, hold) => {
  const rest = holds.filter((h) => String(h.userId) !== String(hold.userId));
  return hold.intervale?.length ? [...rest, hold] : rest;
};

export const holdsForMachine = (holds, machineId, day) =>
  holds
    .filter((h) => String(h.userId) !== String(getCurrentUserId()))
    .filter((h) => h.machine === machineId && isSameDay(parseApiDate(h.data), day))
    .flatMap((h) =>
      h.intervale.map((iv) => ({
        userId: String(h.userId),
        name: h.numeComplet || '',
        start: atMinutes(day, timeToMinutes(iv.startTime)),
        end: atMinutes(day, timeToMinutes(iv.endTime)),
      })),
    );

export const holdsApi = {
  async getAll(camin) {
    return (await send(AXIOS.get(`/programari/${camin}/hold`))) || [];
  },

  set(machineId, day, ranges) {
    return send(AXIOS.put('/programari/hold', holdBody(requireActiveCamin(), machineId, day, ranges)));
  },

  releaseOnUnload(machineId, day) {
    const caminName = getActiveCamin();
    if (!caminName) return;

    AXIOS.put('/programari/hold', holdBody(caminName, machineId, day, []), {
      adapter: 'fetch',
      fetchOptions: { keepalive: true },
    }).catch(() => {});
  },
};
