import { addDays, format } from 'date-fns';
import AXIOS, { send } from '@/utils/Axios_config';
import { requireActiveCamin } from '@/context/sessionStore';
import { isoToApiDate, minutesToTime, timeToMinutes } from '@/utils/apiFormat';
import { DEFAULT_SETTINGS, SLOT_MINUTES, formatClock } from '@/models/settingsModel';
import { dateLocale, t } from '@/i18n/i18n';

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

/**
 * Întoarce perioada unei mentenanțe pe bucăți (`dateLabel` și `timeLabel`),
 * ca să poată fi afișată curat pe rânduri separate în cardul aparatului.
 */
export const getMaintenancePeriodParts = (maintenance, settings = null) => {
  const locale = dateLocale();
  const startDay = new Date(`${maintenance.startDate}T00:00:00`);
  const endDay = new Date(`${maintenance.endDate || maintenance.startDate}T00:00:00`);
  const startLabel = format(startDay, 'dd MMM', { locale });
  const dateLabel =
    !maintenance.endDate || maintenance.endDate === maintenance.startDate
      ? startLabel
      : `${startLabel} – ${format(endDay, 'dd MMM', { locale })}`;

  const openMinutes = settings?.openMinutes ?? DEFAULT_SETTINGS.openMinutes;
  const closeMinutes = settings?.closeMinutes ?? DEFAULT_SETTINGS.closeMinutes;
  const isAllDay = maintenance.startMinutes <= openMinutes && maintenance.endMinutes >= closeMinutes;
  const timeLabel = isAllDay
    ? t('Toată ziua')
    : `${formatClock(maintenance.startMinutes)} – ${formatClock(maintenance.endMinutes)}`;

  return { dateLabel, timeLabel };
};

/**
 * Verifică dacă mentenanțele acoperă TOATE intervalele rezervabile din fereastra de programare
 * (`azi` până la `azi + maxAdvanceDays`). Dacă da, mașina nu are niciun slot liber în toată
 * fereastra și nu mai poate fi accesată.
 */
export const isFullyBlockedByMaintenance = (maintenances, settings, now = new Date()) => {
  if (!maintenances?.length || !settings) return false;
  const openMinutes = settings.openMinutes ?? DEFAULT_SETTINGS.openMinutes;
  const closeMinutes = settings.closeMinutes ?? DEFAULT_SETTINGS.closeMinutes;
  const maxAdvanceDays = settings.maxAdvanceDays ?? DEFAULT_SETTINGS.maxAdvanceDays;
  const blockPastSlots = settings.blockPastSlots ?? DEFAULT_SETTINGS.blockPastSlots;

  let checkedAnyBookableSlot = false;
  for (let offset = 0; offset <= maxAdvanceDays; offset += 1) {
    const dayDate = addDays(now, offset);
    const dayKey = localIsoDate(dayDate);

    for (let min = openMinutes; min < closeMinutes; min += SLOT_MINUTES) {
      if (offset === 0 && blockPastSlots) {
        const slotEnd = new Date(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate(), 0, min + SLOT_MINUTES, 0);
        if (slotEnd <= now) continue;
      }
      checkedAnyBookableSlot = true;
      const covered = maintenances.some((m) => {
        const endDate = m.endDate || m.startDate;
        if (dayKey < m.startDate || dayKey > endDate) return false;
        return min < m.endMinutes && min + SLOT_MINUTES > m.startMinutes;
      });
      if (!covered) return false;
    }
  }
  return checkedAnyBookableSlot;
};

/**
 * Calculează în câte milisecunde începe sau se termină următoarea mentenanță relevantă (azi sau la miezul nopții),
 * ca UI-ul să treacă automat în/din mentenanță la secunda exactă, fără refresh.
 */
export const nextMaintenanceTransitionMs = (maintenances, now = new Date()) => {
  if (!maintenances?.length) return null;
  const day = localIsoDate(now);
  const nowMs = now.getTime();
  const baseDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
  let best = null;

  for (const m of maintenances) {
    const endDate = m.endDate || m.startDate;
    if (day >= m.startDate && day <= endDate) {
      const startMs = baseDay + m.startMinutes * 60000;
      const endMs = baseDay + m.endMinutes * 60000;
      if (startMs > nowMs && (best === null || startMs < best)) best = startMs;
      if (endMs > nowMs && (best === null || endMs < best)) best = endMs;
    }
  }

  const nextMidnight = baseDay + 24 * 60 * 60000;
  if (best === null || nextMidnight < best) best = nextMidnight;
  return Math.max(500, best - nowMs + 250);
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
