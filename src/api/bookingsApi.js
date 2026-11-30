import { isSameDay, startOfDay } from "date-fns";
import AXIOS, { send } from "@/utils/Axios_config";
import { subscribe, invalidate } from "@/live/cache";
import { cacheKeys, isBookingsKey } from "@/live/keys";
import { getCurrentUserId, requireActiveCamin } from "@/context/sessionStore";
import { atMinutes, parseApiDate, timeToMinutes, toApiDate, toApiRange } from "@/utils/apiFormat";

export const toBooking = (p) => {
  const day = parseApiDate(p.data);
  return {
    id: String(p.id),
    machineId: String(p.machine),
    start: atMinutes(day, timeToMinutes(p.program.startTime)),
    end: atMinutes(day, timeToMinutes(p.program.endTime)),
    status: p.status === "OK" || !p.status ? "active" : "cancelled",
    cancelReason: p.adminMessage || "",
    userName: p.numeComplet || "",
    room: p.camera || "",
    phone: p.numarTelefon || "",
    userId: String(p.userId),
    mine: String(p.userId) === String(getCurrentUserId()),
  };
};

const getUpcoming = async (camin, from) => {
  try {
    const list = await send(AXIOS.get(`/programari/${camin}`, { params: { data: toApiDate(from) } }));
    return list || [];
  } catch (error) {
    if (error.code === "InvalidDate") return [];
    throw error;
  }
};

const subscribeUpcoming = (filter, onData, onError) => {
  const camin = requireActiveCamin();
  const today = startOfDay(new Date());
  return subscribe(
    cacheKeys.upcoming(camin, toApiDate(today)),
    () => getUpcoming(camin, today),
    (list) => onData(list.map(toBooking).filter(filter)),
    onError
  );
};

const subscribeDay = (date, onData, onError) => {
  return subscribeUpcoming((b) => isSameDay(b.start, date), onData, onError);
};

const refresh = (camin) => invalidate(isBookingsKey(camin));

const deleteAndRefresh = async (id) => {
  const camin = requireActiveCamin();
  try {
    return await send(AXIOS.delete(`/programari/${id}`));
  } finally {
    await refresh(camin);
  }
};

export const bookingsApi = {
  subscribeDay,

  subscribeMachineBookings(machineId, date, onData, onError) {
    return subscribeDay(
      date,
      (list) => onData(list.filter((b) => b.machineId === String(machineId))),
      onError
    );
  },

  subscribeMyBookings(onData, onError) {
    const camin = requireActiveCamin();
    return subscribe(
      cacheKeys.myBookings(camin),
      async () => (await send(AXIOS.get(`/programari/${camin}/me`))) || [],
      (list) => onData(list.map((p) => ({ ...toBooking(p), mine: true }))),
      onError
    );
  },

  subscribeAll(onData, onError) {
    return subscribeUpcoming(() => true, onData, onError);
  },

  async create(machineId, ranges) {
    const caminName = requireActiveCamin();
    try {
      for (const range of ranges) {
        await send(
          AXIOS.post("/programari/", {
            caminName,
            machine: String(machineId),
            data: toApiDate(range.start),
            program: toApiRange(range),
          })
        );
      }
    } finally {
      await refresh(caminName);
    }
  },

  cancel: deleteAndRefresh,

  remove: deleteAndRefresh,

  async adminCancel(id, reason) {
    const camin = requireActiveCamin();
    try {
      return await send(
        AXIOS.put("/programari/", { id, status: "CANCEL", adminMessage: reason.trim() })
      );
    } finally {
      await refresh(camin);
    }
  },

  async release() {
    throw { status: 501 };
  },
};

export const getBookings = (camin, from) =>
  send(AXIOS.get(`/programari/${camin}`, { params: { data: toApiDate(from) } }));

export const getMyBookings = (camin) =>
  send(AXIOS.get(`/programari/${camin}/me`));

export const createBooking = (caminName, machine, range) =>
  send(
    AXIOS.post("/programari/", {
      caminName,
      machine,
      data: toApiDate(range.start),
      program: toApiRange(range),
    })
  );

export const deleteBooking = (id) =>
  send(AXIOS.delete(`/programari/${id}`));

export const adminCancelBooking = (id, reason) =>
  send(AXIOS.put("/programari/", { id, status: "CANCEL", adminMessage: reason }));
