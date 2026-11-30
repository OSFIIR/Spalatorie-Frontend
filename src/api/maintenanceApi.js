/**
 * @fileoverview Serviciul pentru mentenanțe (perioade în care o mașină nu poate fi rezervată).
 *
 * Adminul alege una sau mai multe mașini, un interval de zile și un interval orar (același în fiecare zi),
 * plus un motiv. Opțional, toți studenții căminului primesc email.
 *
 * CE SE ÎNTÂMPLĂ CU PROGRAMĂRILE CARE SE SUPRAPUN?
 * Backendul le anulează automat (status „anulat”, cu motivul „Mentenanță: …”) și le trimite live, deci
 * studentul le vede anulate în „Rezervările mele”, cu motivul. După aceea, backendul refuză orice programare
 * nouă peste mentenanță. Dacă mentenanța e ștearsă, aparatele redevin rezervabile, dar programările anulate
 * rămân anulate.
 *
 * DE UNDE VIN DATELE
 * - `GET /mentenante/{camin}`: toate mentenanțele active sau viitoare ale căminului (lista din panoul de admin);
 * - `GET /mentenante/{camin}/{mașină}`: doar ale unei mașini (orarul și cardul mașinii).
 * Backendul întoarce doar mentenanțele care nu s-au terminat încă. Ambele liste stau în cache și se
 * actualizează live: serverul trimite `UPSERT` / `DELETE` pe topic-ul `mentenante` (vezi `live/socket.js`).
 *
 * FORMATUL DIN INTERFAȚĂ
 * Serverul trimite `{ id, machines, interval: { dateStart, dateEnd }, program: { startTime, endTime }, motiv }`,
 * cu date `dd/MM/yyyy`. Interfața compară zile ca text `yyyy-MM-dd` și ore în minute, deci `toMaintenance`
 * le transformă: `{ id, machineIds, startDate, endDate, startMinutes, endMinutes, reason }`.
 */
import { http } from './client';
import { ApiError } from './errors';
import { invalidate, subscribe } from '@/live/cache';
import { cacheKeys, isBookingsKey } from '@/live/keys';
import { requireActiveCamin } from '@/context/sessionStore';
import { isIsoDate, isoToApiDate, minutesToTime, timeToMinutes } from '@/utils/apiFormat';

const encode = encodeURIComponent;

/**
 * @param {string} value `21/11/2026`.
 * @returns {string} `2026-11-21` (sau text gol dacă lipsește).
 */
const apiDateToIso = (value) => {
  const [d, m, y] = String(value ?? '').split('/');
  return y && m && d ? `${y}-${m}-${d}` : '';
};

/**
 * @typedef {object} Maintenance
 * @property {string} id
 * @property {string[]} machineIds Ex. `['M1', 'U2']`.
 * @property {string} startDate Prima zi, `yyyy-MM-dd`.
 * @property {string} endDate Ultima zi, `yyyy-MM-dd`.
 * @property {number} startMinutes Ora de început, în minute de la miezul nopții.
 * @property {number} endMinutes Ora de sfârșit, în minute.
 * @property {string} reason Motivul scris de admin.
 */

/**
 * @param {object} m `MentenanteResponse` de la server.
 * @returns {Maintenance}
 */
const toMaintenance = (m) => ({
  id: String(m.id),
  machineIds: Array.isArray(m.machines) ? m.machines.map(String) : [],
  startDate: apiDateToIso(m.interval?.dateStart),
  endDate: apiDateToIso(m.interval?.dateEnd),
  startMinutes: timeToMinutes(m.program?.startTime),
  endMinutes: timeToMinutes(m.program?.endTime),
  reason: String(m.motiv ?? ''),
});

/**
 * Cere o listă de mentenanțe; răspunsul gol devine listă goală.
 *
 * @param {string} path
 * @returns {Promise<object[]>}
 */
const fetchList = async (path) => {
  const list = await http.get(path);
  return Array.isArray(list) ? list : [];
};

/**
 * Verifică datele înainte de trimitere, ca userul să primească imediat un mesaj clar.
 * Backendul le verifică oricum din nou: nu ne bazăm niciodată doar pe verificările din browser.
 *
 * @param {{ machines: string[], startDate: string, endDate: string, startMinutes: number, endMinutes: number, reason: string }} input
 * @returns {boolean}
 */
const isValid = ({ machines, startDate, endDate, startMinutes, endMinutes, reason }) =>
  machines.length > 0
  && isIsoDate(startDate)
  && isIsoDate(endDate)
  && endDate >= startDate
  && startMinutes < endMinutes
  && reason.length >= 6
  && reason.length <= 500;

/**
 * Verifică datele din formular și construiește corpul cererii, în formatul serverului.
 * Îl folosesc atât `create`, cât și `previewConflicts`: previzualizarea trebuie să întrebe exact despre
 * mentenanța care urmează să fie creată, altfel ar arăta alte programări decât cele care se anulează.
 *
 * @param {{ machineIds: string[], startDate: string, endDate: string, startMinutes: number, endMinutes: number, motiv: string, sendEmail?: boolean }} input
 * @param {string} caminName
 * @returns {object} `CreateMentenanteRequest`.
 * @throws {ApiError} `INVALID_REQUEST` dacă datele nu sunt valide.
 */
const toRequestBody = ({ machineIds, startDate, endDate, startMinutes, endMinutes, motiv, sendEmail }, caminName) => {
  const input = {
    machines: Array.isArray(machineIds) ? machineIds.map(String) : [],
    startDate,
    endDate,
    startMinutes,
    endMinutes,
    reason: String(motiv ?? '').trim(),
  };
  if (!isValid(input)) throw new ApiError(422, 'INVALID_REQUEST');
  return {
    caminName,
    machines: input.machines,
    interval: { dateStart: isoToApiDate(startDate), dateEnd: isoToApiDate(endDate) },
    program: { startTime: minutesToTime(startMinutes), endTime: minutesToTime(endMinutes) },
    motiv: input.reason,
    sendEmail: Boolean(sendEmail),
  };
};

/**
 * @typedef {object} MaintenanceConflict O programare care ar fi anulată de mentenanță.
 * @property {string} id
 * @property {string} userName Numele studentului.
 * @property {string} room Camera lui.
 * @property {string} machineId Ex. `M2`.
 * @property {string} date Ziua, `yyyy-MM-dd`.
 * @property {number} startMinutes Ora de început, în minute.
 * @property {number} endMinutes Ora de sfârșit, în minute.
 */

/**
 * @param {object} p `ProgramareResponse` de la server.
 * @returns {MaintenanceConflict}
 */
const toConflict = (p) => ({
  id: String(p.id),
  userName: String(p.numeComplet ?? ''),
  room: String(p.camera ?? ''),
  machineId: String(p.machine ?? ''),
  date: apiDateToIso(p.data),
  startMinutes: timeToMinutes(p.program?.startTime),
  endMinutes: timeToMinutes(p.program?.endTime),
});

/**
 * După o creare sau ștergere, reîncarcă listele de mentenanțe și programările căminului
 * (crearea poate anula programări, deci și orarul se schimbă).
 *
 * @param {string} camin
 */
const refreshAfterChange = (camin) =>
  invalidate((key) =>
    key === cacheKeys.maintenanceAll(camin)
    || key.startsWith(cacheKeys.maintenancePrefix(camin))
    || isBookingsKey(camin)(key)
  );

export const maintenanceApi = {
  /**
   * Toate mentenanțele active sau viitoare ale căminului activ (panoul de admin).
   *
   * @param {(list: Maintenance[]) => void} onData
   * @param {(error: unknown) => void} [onError]
   * @returns {() => void} Funcția de dezabonare.
   */
  subscribeAll(onData, onError) {
    const camin = requireActiveCamin();
    return subscribe(
      cacheKeys.maintenanceAll(camin),
      () => fetchList(`/mentenante/${encode(camin)}`),
      (list) => onData(list.map(toMaintenance)),
      onError
    );
  },

  /**
   * Mentenanțele unei mașini (orarul și cardul ei).
   *
   * @param {string} machineId
   * @param {(list: Maintenance[]) => void} onData
   * @param {(error: unknown) => void} [onError]
   * @returns {() => void} Funcția de dezabonare.
   */
  subscribeMachine(machineId, onData, onError) {
    const camin = requireActiveCamin();
    return subscribe(
      cacheKeys.maintenance(camin, machineId),
      () => fetchList(`/mentenante/${encode(camin)}/${encode(machineId)}`),
      (list) => onData(list.map(toMaintenance)),
      onError
    );
  },

  /**
   * Creează o mentenanță.
   *
   * @param {object} input
   * @param {string[]} input.machineIds Ex. `['M1', 'U2']`.
   * @param {string} input.startDate Prima zi, `yyyy-MM-dd` (formatul unui `<input type="date">`).
   * @param {string} input.endDate Ultima zi, `yyyy-MM-dd`.
   * @param {number} input.startMinutes Ora de început, în minute de la miezul nopții.
   * @param {number} input.endMinutes Ora de sfârșit, în minute.
   * @param {string} input.motiv Motivul, 6–500 de caractere.
   * @param {boolean} input.sendEmail Dacă anunțăm studenții pe email.
   */
  async create(input) {
    const caminName = requireActiveCamin();
    const body = toRequestBody(input, caminName);
    try {
      return await http.post('/mentenante/', body);
    } finally {
      await refreshAfterChange(caminName);
    }
  },

  /**
   * Întreabă serverul ce programări ar anula mentenanța, FĂRĂ s-o creeze.
   *
   * Panoul de admin o cheamă la „Salvează”: dacă lista nu e goală, adminul vede în dialog cine își pierde
   * programarea și confirmă. Lista e doar informativă: dacă între timp cineva rezervă în același interval,
   * crearea găsește și anulează și programarea aceea (serverul caută din nou conflictele când creează).
   *
   * Primește exact aceleași date ca `create`.
   *
   * @param {Parameters<typeof maintenanceApi.create>[0]} input
   * @returns {Promise<MaintenanceConflict[]>} Programările afectate, ordonate după zi și oră.
   */
  async previewConflicts(input) {
    const caminName = requireActiveCamin();
    const list = await http.post('/mentenante/conflicte', toRequestBody(input, caminName));
    return (Array.isArray(list) ? list : [])
      .map(toConflict)
      .sort((a, b) => a.date.localeCompare(b.date) || a.startMinutes - b.startMinutes);
  },

  /**
   * Șterge o mentenanță. Mașinile redevin rezervabile în acel interval, live, pentru toți.
   *
   * @param {string} id
   * @returns {Promise<boolean>}
   */
  async remove(id) {
    if (!id) throw new ApiError(422, 'INVALID_REQUEST');
    const caminName = requireActiveCamin();
    try {
      return await http.delete(`/mentenante/${encode(id)}`);
    } finally {
      await refreshAfterChange(caminName);
    }
  },
};
