import AXIOS, { send } from "@/utils/Axios_config";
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

export const applyMaintenanceChange = (list, { action, mentenanta }, machineId) => {
  const rest = list.filter((m) => m.id !== String(mentenanta.id));
  if (action === "DELETE") return rest;
  if (machineId && !mentenanta.machines.includes(machineId)) return rest;
  return [...rest, toMaintenance(mentenanta)];
};

const getList = async (path) => ((await send(AXIOS.get(path))) || []).map(toMaintenance);

export const maintenanceApi = {
  getAll(camin) {
    return getList(`/mentenante/${camin}`);
  },

  getForMachine(camin, machineId) {
    return getList(`/mentenante/${camin}/${machineId}`);
  },

  async previewConflicts(input) {
    const list = await send(AXIOS.post("/mentenante/conflicte", toRequestBody(input, requireActiveCamin())));
    return (list || [])
      .map(toConflict)
      .sort((a, b) => a.date.localeCompare(b.date) || a.startMinutes - b.startMinutes);
  },

  create(input) {
    return send(AXIOS.post("/mentenante/", toRequestBody(input, requireActiveCamin())));
  },

  remove(id) {
    return send(AXIOS.delete(`/mentenante/${id}`));
  },
};
