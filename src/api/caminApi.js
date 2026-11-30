import AXIOS, { send } from "@/utils/Axios_config";
import { subscribe, invalidate } from "@/live/cache";
import { cacheKeys } from "@/live/keys";
import { requireActiveCamin } from "@/context/sessionStore";
import { DEFAULT_SETTINGS, SLOT_MINUTES, toDryerStyle } from "@/models/settingsModel";
import { minutesToTime, timeToMinutes } from "@/utils/apiFormat";

const getCamin = (camin) => send(AXIOS.get(`/camin/${camin}`));

const sendForm = (method, payload, files = []) => {
  const form = new FormData();
  form.append("camin", new Blob([JSON.stringify(payload)], { type: "application/json" }));
  files.forEach((file) => form.append("files", file, file.name));

  return send(
    AXIOS[method]("/camin/", form, { headers: { "Content-Type": "multipart/form-data" } })
  );
};

export const subscribeActiveCamin = (onData, onError) => {
  const camin = requireActiveCamin();
  return subscribe(cacheKeys.camin(camin), () => getCamin(camin), onData, onError);
};

export const updateActiveCamin = async (changes, files = []) => {
  const camin = requireActiveCamin();
  const current = await getCamin(camin);
  const updated = await sendForm("put", { id: current.id, ...changes }, files);
  await invalidate((key) => key === cacheKeys.camin(camin));
  return updated;
};

const toSettings = (camin) => {
  const openMinutes = camin.program ? timeToMinutes(camin.program.startTime) : DEFAULT_SETTINGS.openMinutes;
  const closeMinutes = camin.program ? timeToMinutes(camin.program.endTime) : DEFAULT_SETTINGS.closeMinutes;
  const totalSlots = Math.floor((closeMinutes - openMinutes) / SLOT_MINUTES);

  return {
    openMinutes,
    closeMinutes,
    maxSlots: camin.intervaleMax || DEFAULT_SETTINGS.maxSlots,
    maxWasherSlotsPerDay: totalSlots,
    maxDryerSlotsPerDay: totalSlots,
    blockPastSlots: true,
    maxAdvanceDays: camin.nrMaxZile || DEFAULT_SETTINGS.maxAdvanceDays,
    dryerStyle: toDryerStyle(camin.dryerStyle ?? camin.dryerSyle),
  };
};

export const caminApi = {
  async names() {
    return (await send(AXIOS.get("/camin/all"))) || [];
  },

  create(payload, files) {
    return sendForm("post", payload, files);
  },

  update(changes, files) {
    return updateActiveCamin(changes, files);
  },

  documentUrl(camin, id) {
    return `${AXIOS.defaults.baseURL}/camin/${camin}/documents/${id}`;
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
    if (settings.maxAdvanceDays !== undefined) changes.nrMaxZile = settings.maxAdvanceDays;
    await updateActiveCamin(changes);
  },
};
