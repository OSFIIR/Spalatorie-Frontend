import { http, apiUrl } from '@/core/http/client';
import { subscribe, invalidate } from '@/core/live/cache';
import { cacheKeys } from '@/core/live/keys';
import { requireActiveCamin } from '@/core/session/sessionStore';
import { DEFAULT_SETTINGS, SLOT_MINUTES } from './settingsModel';
import { minutesToTime, timeToMinutes } from '@/shared/utils/apiFormat';

const encode = encodeURIComponent;

const fetchCamin = (camin) => http.get(`/camin/${encode(camin)}`);

const caminForm = (payload, files = []) => {
  const form = new FormData();
  form.append('camin', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
  files.forEach((file) => form.append('files', file, file.name));
  return form;
};

export const subscribeActiveCamin = (onData, onError) => {
  const camin = requireActiveCamin();
  return subscribe(cacheKeys.camin(camin), () => fetchCamin(camin), onData, onError);
};

export const updateActiveCamin = async (changes, files = []) => {
  const camin = requireActiveCamin();
  const current = await fetchCamin(camin);
  const updated = await http.put('/camin/', caminForm({ id: current.id, ...changes }, files));
  await invalidate((key) => key === cacheKeys.camin(camin));
  return updated;
};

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
  };
};

export const caminApi = {
  get: fetchCamin,

  async names() {
    const list = await http.get('/camin/all');
    return Array.isArray(list) ? list.map(String) : [];
  },

  create(payload, files) {
    return http.post('/camin/', caminForm(payload, files));
  },

  update(changes, files) {
    return updateActiveCamin(changes, files);
  },

  documentUrl(camin, id) {
    return apiUrl(`/camin/${encode(camin)}/documents/${encode(id)}`);
  },

  subscribe(onData, onError) {
    return subscribeActiveCamin(onData, onError);
  },
};

export const settingsApi = {
  subscribe(onData, onError) {
    return subscribeActiveCamin((camin) => onData(toSettings(camin)), onError);
  },

  async update(settings) {
    const changes = {};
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
