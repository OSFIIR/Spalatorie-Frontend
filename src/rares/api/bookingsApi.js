import AXIOS, { send } from '@rares/utils/Axios_config';
import { getCurrentUserId } from '@rares/context/sessionStore';
import { atMinutes, parseApiDate, timeToMinutes, toApiDate, toApiRange } from '@rares/utils/apiFormat';

export const toBooking = (p) => {
  const day = parseApiDate(p.data);
  return {
    id: String(p.id),
    machineId: String(p.machine),
    start: atMinutes(day, timeToMinutes(p.program.startTime)),
    end: atMinutes(day, timeToMinutes(p.program.endTime)),
    status: p.status === 'OK' || !p.status ? 'active' : 'cancelled',
    cancelReason: p.adminMessage || '',
    userName: p.numeComplet || '',
    room: p.camera || '',
    phone: p.numarTelefon || '',
    userId: String(p.userId),
    mine: String(p.userId) === String(getCurrentUserId()),
  };
};

export const getBookings = async (camin, from) => {
  try {
    return await send(AXIOS.get(`/programari/${camin}`, { params: { data: toApiDate(from) } }));
  } catch (error) {
    if (error.code === 'InvalidDate') return [];
    throw error;
  }
};

/**
 * Toate rezervările căminului pentru panoul de admin: și cele terminate sau anulate din ultimele `days` zile,
 * plus toate cele viitoare. Lista obișnuită (`getBookings`) are doar rezervările active, de azi încolo.
 *
 * @param {string} camin
 * @param {number} [days] Câte zile în urmă (serverul acceptă 0–30).
 * @returns {Promise<object[]>} Rezervările, în formatul serverului (se trec prin `toBooking`).
 */
export const getAdminBookings = async (camin, days = 7) => {
  try {
    return (await send(AXIOS.get(`/programari/${camin}/admin`, { params: { zile: days } }))) || [];
  } catch (error) {
    // Serverul nu are încă endpoint-ul (versiune mai veche): arătăm măcar rezervările active.
    if (error.code === 'HTTP_404') return (await getBookings(camin, new Date())) || [];
    throw error;
  }
};

/**
 * Aplică pe o listă de rezervări (formatul serverului) schimbările primite live pe `programari`.
 *
 * - `USER`: un student și-a schimbat numele sau camera; actualizăm toate rezervările lui.
 * - `DELETE`: rezervarea a fost ștearsă de tot; o scoatem.
 * - orice altceva (creată, modificată, anulată): punem varianta nouă în locul celei vechi.
 *
 * @param {object[]} list
 * @param {Array<{ action: string, programare?: object, userId?: string, numeCompletUser?: string, camera?: string }>} changes
 * @param {{ keepCancelled?: boolean }} [options] `keepCancelled: true` = păstrăm și rezervările anulate
 *   (panoul de admin le arată la „Anulate”); altfel le scoatem, ca în orar.
 * @returns {object[]} O listă nouă (React vede schimbarea pentru că nu modificăm lista veche).
 */
export const applyBookingChanges = (list, changes, { keepCancelled = false } = {}) => {
  let next = [...list];

  changes.forEach((change) => {
    if (change.action === 'USER') {
      next = next.map((p) =>
        String(p.userId) === String(change.userId)
          ? { ...p, numeComplet: change.numeCompletUser, camera: change.camera }
          : p,
      );
      return;
    }

    const p = change.programare;
    next = next.filter((old) => String(old.id) !== String(p.id));
    if (change.action !== 'DELETE' && (keepCancelled || p.status === 'OK')) next.push(p);
  });

  return next;
};

export const getMyBookings = (camin) => send(AXIOS.get(`/programari/${camin}/me`));

export const createBooking = (caminName, machine, range) =>
  send(
    AXIOS.post('/programari/', {
      caminName,
      machine,
      data: toApiDate(range.start),
      program: toApiRange(range),
    }),
  );

export const deleteBooking = (id) => send(AXIOS.delete(`/programari/${id}`));

export const adminCancelBooking = (id, reason) =>
  send(AXIOS.put('/programari/', { id, status: 'CANCEL', adminMessage: reason }));
