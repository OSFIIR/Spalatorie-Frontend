import AXIOS, { send } from '@rares/utils/Axios_config';
import { requireActiveCamin } from '@rares/context/sessionStore';
import { DEFAULT_SETTINGS, SLOT_MINUTES, toDryerStyle } from '@rares/models/settingsModel';
import { minutesToTime, timeToMinutes } from '@rares/utils/apiFormat';

export const getCamin = (camin) => send(AXIOS.get(`/camin/${camin}`));

const sendForm = (method, payload, files = []) => {
  const form = new FormData();
  form.append('camin', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
  files.forEach((file) => form.append('files', file, file.name));

  return send(AXIOS[method]('/camin/', form, { headers: { 'Content-Type': 'multipart/form-data' } }));
};

export const toSettings = (camin) => {
  const openMinutes = camin.program ? timeToMinutes(camin.program.startTime) : DEFAULT_SETTINGS.openMinutes;
  const closeMinutes = camin.program ? timeToMinutes(camin.program.endTime) : DEFAULT_SETTINGS.closeMinutes;
  const totalSlots = Math.floor((closeMinutes - openMinutes) / SLOT_MINUTES);

  return {
    openMinutes,
    closeMinutes,
    maxSlots: camin.intervaleMax || DEFAULT_SETTINGS.maxSlots,
    maxWasherSlotsPerDay: totalSlots,
    maxDryerSlotsPerDay: Math.max(
      1,
      Math.min(camin.dryerMaxInt > 0 ? camin.dryerMaxInt : DEFAULT_SETTINGS.maxDryerSlotsPerDay, totalSlots),
    ),
    blockPastSlots: true,
    maxAdvanceDays: camin.nrMaxZile || DEFAULT_SETTINGS.maxAdvanceDays,
    dryerStyle: toDryerStyle(camin.dryerStyle ?? camin.dryerSyle),
  };
};

export const caminApi = {
  async names() {
    return (await send(AXIOS.get('/camin/all'))) || [];
  },

  create(payload, files) {
    return sendForm('post', payload, files);
  },

  async update(changes, files) {
    const current = await getCamin(requireActiveCamin());
    return sendForm('put', { id: current.id, ...changes }, files);
  },

  documentUrl(camin, id) {
    return `${AXIOS.defaults.baseURL}/camin/${camin}/documents/${id}`;
  },

  /**
   * Camerele unui cămin, pentru alegerea camerei (`GET /camin/{camin}/camere`).
   *
   * Serverul trimite separat intervalele (`cameraResponses`) și camerele speciale (`camereSpeciale`).
   * Le transformăm aici în forma folosită peste tot în aplicație.
   *
   * @param {string} camin Ex. `P4`.
   * @returns {Promise<{ ranges: Array<{ cameraStart: string, cameraEnd: string }>, specials: string[] }>}
   */
  async rooms(camin) {
    const body = (await send(AXIOS.get(`/camin/${encodeURIComponent(camin)}/camere`))) || {};
    return {
      ranges: (body.cameraResponses ?? []).map((c) => ({
        cameraStart: String(c.cameraStart ?? ''),
        cameraEnd: String(c.cameraEnd ?? ''),
      })),
      specials: (body.camereSpeciale ?? []).map((c) => String(c.cameraName ?? '')).filter(Boolean),
    };
  },
};

export const settingsApi = {
  update(settings) {
    const changes = {};
    if (settings.dryerStyle !== undefined) {
      changes.dryerStyle = toDryerStyle(settings.dryerStyle);
    }
    if (settings.openMinutes !== undefined && settings.closeMinutes !== undefined) {
      changes.program = {
        startTime: minutesToTime(settings.openMinutes),
        endTime: minutesToTime(settings.closeMinutes),
      };
    }
    if (settings.maxSlots !== undefined) changes.intervaleMax = settings.maxSlots;
    if (settings.maxDryerSlotsPerDay !== undefined) changes.dryerMaxInt = settings.maxDryerSlotsPerDay;
    if (settings.maxAdvanceDays !== undefined) changes.nrMaxZile = settings.maxAdvanceDays;
    return caminApi.update(changes);
  },
};
