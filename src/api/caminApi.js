/**
 * @fileoverview Serviciul pentru cămin: detalii, setări, documente, creare.
 *
 * CE E UN „SERVICIU API”?
 * Un fișier care știe să vorbească cu un anumit grup de endpoint-uri ale backendului.
 * Paginile nu scriu niciodată URL-uri sau formate de date: cheamă `caminApi.get(...)`,
 * iar serviciul se ocupă de cerere și transformă răspunsul în forma de care are nevoie interfața.
 * Dacă backendul își schimbă un endpoint, modificăm doar aici.
 *
 * Detaliile căminului sunt ținute în cache (cheia `camin:<nume>`), iar mașinile (`machinesApi`)
 * și setările (`settingsApi`) sunt calculate din aceleași date, deci o singură cerere le servește pe toate.
 */
import { http, apiUrl } from './client';
import { subscribe, invalidate } from '@/live/cache';
import { cacheKeys } from '@/live/keys';
import { requireActiveCamin } from '@/context/sessionStore';
import { DEFAULT_SETTINGS, SLOT_MINUTES, toDryerStyle } from '@/models/settingsModel';
import { minutesToTime, timeToMinutes } from '@/utils/apiFormat';

/** Prescurtare: codifică un text pentru a fi pus într-un URL (ex. spații, diacritice). */
const encode = encodeURIComponent;

/**
 * Cere detaliile unui cămin de la server.
 *
 * @param {string} camin Numele căminului (ex. `P20`).
 * @returns {Promise<object>} `CaminResponse` din backend (program, nrMasini, intervaleMax, documente...).
 */
const fetchCamin = (camin) => http.get(`/camin/${encode(camin)}`);

/**
 * Construiește corpul `multipart/form-data` cerut de backend la crearea/modificarea căminului:
 * o parte `camin` cu JSON-ul și zero sau mai multe părți `files` cu documentele încărcate.
 *
 * @param {object} payload Datele căminului.
 * @param {File[]} [files] Fișierele PDF ale regulamentului.
 * @returns {FormData}
 */
const caminForm = (payload, files = []) => {
  const form = new FormData();
  form.append('camin', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
  files.forEach((file) => form.append('files', file, file.name));
  return form;
};

/**
 * Abonare la detaliile căminului activ. Primești datele acum și la fiecare schimbare live.
 *
 * @param {(camin: object) => void} onData
 * @param {(error: unknown) => void} [onError]
 * @returns {() => void} Dezabonare.
 */
export const subscribeActiveCamin = (onData, onError) => {
  const camin = requireActiveCamin();
  return subscribe(cacheKeys.camin(camin), () => fetchCamin(camin), onData, onError);
};

/**
 * Modifică căminul activ. Backendul cere `id`-ul căminului, așa că îl citim întâi.
 * După salvare reîncărcăm detaliile, ca toată aplicația să vadă noile valori.
 *
 * @param {object} changes Doar câmpurile schimbate (ex. `{ nrMaxZile: 10 }`).
 * @param {File[]} [files] Documente noi.
 * @returns {Promise<object>} Căminul actualizat.
 */
export const updateActiveCamin = async (changes, files = []) => {
  const camin = requireActiveCamin();
  const current = await fetchCamin(camin);
  const updated = await http.put('/camin/', caminForm({ id: current.id, ...changes }, files));
  await invalidate((key) => key === cacheKeys.camin(camin));
  return updated;
};

/**
 * Transformă detaliile căminului în setările folosite de orar (în minute de la miezul nopții).
 * Exemplu: program 07:00–23:00 → `openMinutes: 420`, `closeMinutes: 1380`.
 *
 * @param {object} camin `CaminResponse`.
 * @returns {{ openMinutes: number, closeMinutes: number, maxSlots: number, maxWasherSlotsPerDay: number,
 *   maxDryerSlotsPerDay: number, blockPastSlots: boolean, maxAdvanceDays: number }}
 */
const toSettings = (camin) => {
  const openMinutes = camin?.program?.startTime != null
    ? timeToMinutes(camin.program.startTime)
    : DEFAULT_SETTINGS.openMinutes;
  const closeMinutes = camin?.program?.endTime != null
    ? timeToMinutes(camin.program.endTime)
    : DEFAULT_SETTINGS.closeMinutes;
  const totalSlots = Math.max(1, Math.floor((closeMinutes - openMinutes) / SLOT_MINUTES));
  const maxSlots = Math.max(1, Math.min(Number(camin?.intervaleMax) || DEFAULT_SETTINGS.maxSlots, totalSlots));
  return {
    openMinutes,
    closeMinutes,
    maxSlots,
    maxWasherSlotsPerDay: totalSlots,
    maxDryerSlotsPerDay: totalSlots,
    blockPastSlots: true,
    maxAdvanceDays: Number(camin?.nrMaxZile) || DEFAULT_SETTINGS.maxAdvanceDays,
    // Răspunsurile existente pot folosi numele serializat cu typo.
    dryerStyle: toDryerStyle(camin?.dryerStyle ?? camin?.dryerSyle),
  };
};

/** Operațiile pe cămin. */
export const caminApi = {
  /** @param {string} camin @returns {Promise<object>} Detaliile unui cămin anume. */
  get: fetchCamin,

  /** @returns {Promise<string[]>} Numele tuturor căminelor (pentru formularele de înregistrare). */
  async names() {
    const list = await http.get('/camin/all');
    return Array.isArray(list) ? list.map(String) : [];
  },

  /**
   * Creează un cămin nou (pagina „Înregistrează-ți căminul”).
   *
   * @param {object} payload
   * @param {File[]} files
   */
  create(payload, files) {
    return http.post('/camin/', caminForm(payload, files));
  },

  /** Modifică căminul activ. Vezi `updateActiveCamin`. */
  update(changes, files) {
    return updateActiveCamin(changes, files);
  },

  /**
   * Link direct de descărcare a unui document (pus în `href`, browserul trimite singur cookie-ul).
   *
   * @param {string} camin
   * @param {string | number} id
   * @returns {string}
   */
  documentUrl(camin, id) {
    return apiUrl(`/camin/${encode(camin)}/documents/${encode(id)}`);
  },

  /** Abonare la detaliile căminului activ. */
  subscribe(onData, onError) {
    return subscribeActiveCamin(onData, onError);
  },
};

/** Setările de rezervare ale căminului (program, limite), în forma folosită de interfață. */
export const settingsApi = {
  /**
   * @param {(settings: ReturnType<typeof toSettings>) => void} onData
   * @param {(error: unknown) => void} [onError]
   * @returns {() => void}
   */
  subscribe(onData, onError) {
    return subscribeActiveCamin((camin) => onData(toSettings(camin)), onError);
  },

  /**
   * Salvează setările din panoul de admin. Trimite doar ce s-a completat.
   *
   * @param {{ openMinutes?: number, closeMinutes?: number, maxSlots?: number, maxAdvanceDays?: number, dryerStyle?: 'SAME' | 'FIRST_COME' }} settings
   */
  async update(settings) {
    const changes = {};
    if (settings.dryerStyle !== undefined) changes.dryerStyle = toDryerStyle(settings.dryerStyle);
    if (settings.openMinutes !== undefined && settings.closeMinutes !== undefined) {
      changes.program = {
        startTime: minutesToTime(settings.openMinutes),
        endTime: minutesToTime(settings.closeMinutes),
      };
    }
    if (settings.maxSlots !== undefined) changes.intervaleMax = settings.maxSlots;
    if (settings.maxAdvanceDays !== undefined) changes.nrMaxZile = settings.maxAdvanceDays;
    await updateActiveCamin(changes);
  },
};
