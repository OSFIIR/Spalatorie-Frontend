import AXIOS, { send } from "@/utils/Axios_config";
import { invalidate, subscribe } from "@/live/cache";
import { cacheKeys, isBookingsKey } from "@/live/keys";
import { requireActiveCamin } from "@/context/sessionStore";
import { isoToApiDate, minutesToTime, timeToMinutes } from "@/utils/apiFormat";

const toIsoDate = (value) => {
  const [d, m, y] = value.split("/");
  return `${y}-${m}-${d}`;
};

const toMaintenance = (m) => ({
  id: String(m.id),
  machineIds: m.machines || [],
  startDate: toIsoDate(m.interval.dateStart),
  endDate: toIsoDate(m.interval.dateEnd),
  startMinutes: timeToMinutes(m.program.startTime),
  endMinutes: timeToMinutes(m.program.endTime),
  reason: m.motiv || "",
});

const toConflict = (p) => ({
  id: String(p.id),
  userName: p.numeComplet || "",
  room: p.camera || "",
  machineId: p.machine,
  date: toIsoDate(p.data),
  startMinutes: timeToMinutes(p.program.startTime),
  endMinutes: timeToMinutes(p.program.endTime),
});

const toRequestBody = (input, caminName) => ({
  caminName,
  machines: input.machineIds,
  interval: { dateStart: isoToApiDate(input.startDate), dateEnd: isoToApiDate(input.endDate) },
  program: { startTime: minutesToTime(input.startMinutes), endTime: minutesToTime(input.endMinutes) },
  motiv: input.motiv.trim(),
  sendEmail: input.sendEmail,
});

const refresh = (camin) =>
  invalidate(
    (key) =>
      key === cacheKeys.maintenanceAll(camin) ||
      key.startsWith(cacheKeys.maintenancePrefix(camin)) ||
      isBookingsKey(camin)(key)
  );

const subscribeList = (key, path, onData, onError) =>
  subscribe(
    key,
    async () => (await send(AXIOS.get(path))) || [],
    (list) => onData(list.map(toMaintenance)),
    onError
  );

export const maintenanceApi = {
  subscribeAll(onData, onError) {
    const camin = requireActiveCamin();
    return subscribeList(cacheKeys.maintenanceAll(camin), `/mentenante/${camin}`, onData, onError);
  },

  subscribeMachine(machineId, onData, onError) {
    const camin = requireActiveCamin();
    return subscribeList(
      cacheKeys.maintenance(camin, machineId),
      `/mentenante/${camin}/${machineId}`,
      onData,
      onError
    );
  },

  async previewConflicts(input) {
    const list = await send(AXIOS.post("/mentenante/conflicte", toRequestBody(input, requireActiveCamin())));
    return (list || [])
      .map(toConflict)
      .sort((a, b) => a.date.localeCompare(b.date) || a.startMinutes - b.startMinutes);
  },

  async create(input) {
    const camin = requireActiveCamin();
    try {
      return await send(AXIOS.post("/mentenante/", toRequestBody(input, camin)));
    } finally {
      await refresh(camin);
    }
  },

  async remove(id) {
    const camin = requireActiveCamin();
    try {
      return await send(AXIOS.delete(`/mentenante/${id}`));
    } finally {
      await refresh(camin);
    }
  },
};
