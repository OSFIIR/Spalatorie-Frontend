import AXIOS, { send } from '@rares/utils/Axios_config';
import { requireActiveCamin } from '@rares/context/sessionStore';
import { isoToApiDate, minutesToTime, timeToMinutes } from '@rares/utils/apiFormat';

const toIsoDate = (value) => {
  const [d, m, y] = value.split('/');
  return `${y}-${m}-${d}`;
};

const toMaintenance = (m) => ({
  id: String(m.id),
  machineIds: m.machines || [],
  startDate: toIsoDate(m.interval.dateStart),
  endDate: toIsoDate(m.interval.dateEnd),
  startMinutes: timeToMinutes(m.program.startTime),
  endMinutes: timeToMinutes(m.program.endTime),
  reason: m.motiv || '',
});

const toConflict = (p) => ({
  id: String(p.id),
  userName: p.numeComplet || '',
  room: p.camera || '',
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

/**
 * Data calendaristică locală a unui moment, ca text `YYYY-MM-DD`.
 *
 * De ce nu `date.toISOString()`? Aceea dă data în UTC: la 01:30 noaptea, în România, ar întoarce încă ziua
 * de ieri. Mentenanțele sunt salvate în ora locală a căminului, deci comparăm tot cu data locală.
 *
 * @param {Date} date
 * @returns {string}
 */
const localIsoDate = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/**
 * Spune dacă o mentenanță ține aparatele oprite chiar în momentul `date`.
 *
 * O mentenanță are o perioadă de zile (`startDate` → `endDate`) și, în fiecare dintre aceste zile, același
 * interval orar (`startMinutes` → `endMinutes`, în minute de la miezul nopții). Exemplu: 10–12 martie,
 * 08:00–10:00 oprește aparatele în fiecare dintre cele trei zile, doar între 08:00 și 10:00.
 * Deci momentul trebuie să fie și într-una dintre zile, și în intervalul orar.
 *
 * Folosită de cardul mașinii (studenții văd „În mentenanță”) și de panoul de admin (coloana „Mașini oprite”),
 * ca amândouă să decidă la fel.
 *
 * @param {{ startDate: string, endDate?: string, startMinutes: number, endMinutes: number }} maintenance
 * @param {Date} date Momentul verificat, de obicei „acum”.
 * @returns {boolean}
 */
export const isMaintenanceActiveAt = (maintenance, date) => {
  const day = localIsoDate(date);
  const endDate = maintenance.endDate || maintenance.startDate;
  if (day < maintenance.startDate || day > endDate) return false;
  const minutes = date.getHours() * 60 + date.getMinutes();
  return minutes >= maintenance.startMinutes && minutes < maintenance.endMinutes;
};

export const applyMaintenanceChange = (list, { action, mentenanta }, machineId) => {
  const rest = list.filter((m) => m.id !== String(mentenanta.id));
  if (action === 'DELETE') return rest;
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
    const list = await send(AXIOS.post('/mentenante/conflicte', toRequestBody(input, requireActiveCamin())));
    return (list || []).map(toConflict).sort((a, b) => a.date.localeCompare(b.date) || a.startMinutes - b.startMinutes);
  },

  create(input) {
    return send(AXIOS.post('/mentenante/', toRequestBody(input, requireActiveCamin())));
  },

  remove(id) {
    return send(AXIOS.delete(`/mentenante/${id}`));
  },
};
