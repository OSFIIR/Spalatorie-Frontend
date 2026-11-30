import { isSameDay, startOfDay } from "date-fns";
import AXIOS, { send } from "@/utils/Axios_config";
import { subscribe } from "@/live/cache";
import { cacheKeys } from "@/live/keys";
import { getActiveCamin, getCurrentUserId, requireActiveCamin } from "@/context/sessionStore";
import { atMinutes, parseApiDate, timeToMinutes, toApiDate, toApiRange } from "@/utils/apiFormat";

const holdBody = (caminName, machineId, day, ranges) => ({
  caminName,
  machine: machineId,
  data: toApiDate(day),
  intervale: ranges.map(toApiRange),
});

const toHeldRanges = (holds, machineId, day) =>
  holds
    .filter((h) => String(h.userId) !== String(getCurrentUserId()))
    .filter((h) => h.machine === machineId && isSameDay(parseApiDate(h.data), day))
    .flatMap((h) =>
      h.intervale.map((iv) => ({
        userId: String(h.userId),
        name: h.numeComplet || "",
        start: atMinutes(day, timeToMinutes(iv.startTime)),
        end: atMinutes(day, timeToMinutes(iv.endTime)),
      }))
    );

export const holdsApi = {
  subscribeMachine(machineId, day, onData, onError) {
    const camin = requireActiveCamin();
    return subscribe(
      cacheKeys.holds(camin),
      async () => (await send(AXIOS.get(`/programari/${camin}/hold`))) || [],
      (list) => onData(toHeldRanges(list, machineId, startOfDay(day))),
      onError
    );
  },

  set(machineId, day, ranges) {
    return send(AXIOS.put("/programari/hold", holdBody(requireActiveCamin(), machineId, day, ranges)));
  },

  releaseOnUnload(machineId, day) {
    const caminName = getActiveCamin();
    if (!caminName) return;

    AXIOS.put("/programari/hold", holdBody(caminName, machineId, day, []), {
      adapter: "fetch",
      fetchOptions: { keepalive: true },
    }).catch(() => {});
  },
};
