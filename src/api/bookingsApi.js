import AXIOS, { send } from "@/utils/Axios_config";
import { getCurrentUserId } from "@/context/sessionStore";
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

export const getBookings = async (camin, from) => {
  try {
    return await send(AXIOS.get(`/programari/${camin}`, { params: { data: toApiDate(from) } }));
  } catch (error) {
    if (error.code === "InvalidDate") return [];
    throw error;
  }
};

export const applyChanges = (list, changes, keepCancelled = false) => {
  let next = [...list];

  changes.forEach((change) => {
    if (change.action === "USER") {
      next = next.map((p) =>
        String(p.userId) === String(change.userId)
          ? { ...p, numeComplet: change.numeCompletUser, camera: change.camera }
          : p
      );
      return;
    }

    const p = change.programare;
    next = next.filter((old) => String(old.id) !== String(p.id));
    if (change.action === "DELETE") return;
    if (p.status === "OK" || keepCancelled) next.push(p);
  });

  return next;
};

export const getAdminBookings = (camin) =>
  send(AXIOS.get(`/programari/${camin}/admin`));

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
