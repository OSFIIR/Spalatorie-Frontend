/**
 * @fileoverview Serviciul pentru rezervări (programări): citire, creare, anulare.
 *
 * FORMATUL DE LA SERVER vs. FORMATUL DIN INTERFAȚĂ
 * Serverul trimite o programare așa: `{ id, machine: "M1", data: "21/11/2026",
 * program: { startTime: "10:00:00", endTime: "11:00:00" }, numeComplet, camera, ... }`.
 * Interfața are nevoie de obiecte `Date` reale (ca să compare și să formateze ore), deci `toBooking`
 * le transformă în `{ id, machineId, start: Date, end: Date, userName, room, phone, mine }`.
 *
 * DE UNDE VIN DATELE?
 * O singură cerere aduce toate programările căminului de azi până la limita de zile în avans.
 * Orarul unei mașini și lista unei zile sunt doar filtre peste aceeași listă din cache,
 * deci schimbarea zilei sau a mașinii nu face cereri noi.
 */
import { isSameDay, startOfDay } from 'date-fns';
import { http } from './client';
import { ApiError } from './errors';
import { subscribe, invalidate } from '@/live/cache';
import { cacheKeys, isBookingsKey } from '@/live/keys';
import { getCurrentUserId, requireActiveCamin } from '@/context/sessionStore';
import { atMinutes, parseApiDate, timeToMinutes, toApiDate, toApiRange } from '@/utils/apiFormat';

const encode = encodeURIComponent;

/** @returns {ApiError} Eroare pentru date invalide trimise de interfață (nu ajung la server). */
const invalid = () => new ApiError(422, 'INVALID_REQUEST');

/**
 * @typedef {object} Booking
 * @property {string} id
 * @property {string} machineId `M1`, `U2`...
 * @property {Date} start
 * @property {Date} end
 * @property {'active' | 'cancelled'} status
 * @property {string} cancelReason Motivul anulării (scris de admin sau de sistem).
 * @property {string} userName Numele complet al celui care a rezervat.
 * @property {string} room Camera lui.
 * @property {string} phone Telefonul lui (gol dacă serverul nu îl trimite).
 * @property {string} userId
 * @property {boolean} mine `true` dacă e rezervarea userului logat.
 */

/**
 * Transformă o programare de la server în `Booking`.
 *
 * @param {object} p `ProgramareResponse`.
 * @param {string | null} uid Id-ul userului logat, ca să știm dacă e „a mea”.
 * @returns {Booking}
 */
const toBooking = (p, uid) => {
  const day = parseApiDate(p.data);
  return {
    id: String(p.id),
    machineId: String(p.machine ?? ''),
    start: atMinutes(day, timeToMinutes(p.program?.startTime)),
    end: atMinutes(day, timeToMinutes(p.program?.endTime)),
    status: p.status === 'OK' || p.status == null ? 'active' : 'cancelled',
    cancelReason: String(p.adminMessage ?? ''),
    userName: String(p.numeComplet ?? ''),
    room: String(p.camera ?? ''),
    phone: String(p.numarTelefon ?? ''),
    userId: String(p.userId ?? ''),
    mine: uid != null && String(p.userId) === String(uid),
  };
};

/**
 * Cere programările active ale căminului, de la `from` până la ultima zi permisă.
 * `InvalidDate` (ziua nu mai e permisă) înseamnă pur și simplu listă goală.
 *
 * @param {string} camin
 * @param {Date} from
 * @returns {Promise<object[]>}
 */
const fetchUpcoming = async (camin, from) => {
  try {
    const list = await http.get(`/programari/${encode(camin)}?data=${encode(toApiDate(from))}`);
    return Array.isArray(list) ? list : [];
  } catch (error) {
    if (error?.code === 'InvalidDate') return [];
    throw error;
  }
};

/**
 * Abonare la programările viitoare, filtrate.
 *
 * @param {(booking: Booking) => boolean} filter
 * @param {(bookings: Booking[]) => void} onData
 * @param {(error: unknown) => void} [onError]
 * @returns {() => void}
 */
const subscribeUpcoming = (filter, onData, onError) => {
  const camin = requireActiveCamin();
  const today = startOfDay(new Date());
  return subscribe(
    cacheKeys.upcoming(camin, toApiDate(today)),
    () => fetchUpcoming(camin, today),
    (list) => onData(list.map((p) => toBooking(p, getCurrentUserId())).filter(filter)),
    onError
  );
};

/**
 * Abonare la programările unei singure zile.
 *
 * @param {Date} date
 * @param {(bookings: Booking[]) => void} onData
 * @param {(error: unknown) => void} [onError]
 * @returns {() => void}
 */
const subscribeDay = (date, onData, onError) => {
  const day = startOfDay(date);
  return subscribeUpcoming((b) => isSameDay(b.start, day), onData, onError);
};

/**
 * Execută o modificare și, orice s-ar întâmpla (succes sau eroare), reîncarcă programările.
 * `finally` rulează în ambele cazuri. Așa, chiar dacă serverul refuză (ex. slotul a fost luat),
 * ecranul arată varianta reală.
 *
 * @template T
 * @param {string} camin
 * @param {() => Promise<T>} action
 * @returns {Promise<T>}
 */
const withBookingsRefresh = async (camin, action) => {
  try {
    return await action();
  } finally {
    await invalidate(isBookingsKey(camin));
  }
};

/**
 * Șterge (anulează) o programare.
 *
 * @param {string} id
 */
const deleteBooking = async (id) => {
  if (!id) throw invalid();
  const camin = requireActiveCamin();
  return withBookingsRefresh(camin, () => http.delete(`/programari/${encode(id)}`));
};

/**
 * @param {{ start: Date, end: Date }} range
 * @returns {boolean} Dacă intervalul are început înainte de sfârșit.
 */
const isValidRange = ({ start, end }) => start instanceof Date && end instanceof Date && start < end;

export const bookingsApi = {
  /** Programările unei zile, pe toate mașinile. */
  subscribeDay,

  /**
   * Programările unei mașini într-o zi (orarul din `MachineSchedule`).
   *
   * @param {string} machineId
   * @param {Date} date
   * @param {(bookings: Booking[]) => void} onData
   * @param {(error: unknown) => void} [onError]
   * @returns {() => void}
   */
  subscribeMachineBookings(machineId, date, onData, onError) {
    return subscribeDay(date, (list) => onData(list.filter((b) => b.machineId === String(machineId))), onError);
  },

  /**
   * Rezervările userului logat (pagina „Rezervările mele”), inclusiv cele anulate.
   *
   * @param {(bookings: Booking[]) => void} onData
   * @param {(error: unknown) => void} [onError]
   * @returns {() => void}
   */
  subscribeMyBookings(onData, onError) {
    const camin = requireActiveCamin();
    return subscribe(
      cacheKeys.myBookings(camin),
      async () => {
        const list = await http.get(`/programari/${encode(camin)}/me`);
        return Array.isArray(list) ? list : [];
      },
      (list) => onData(list.map((p) => ({ ...toBooking(p, getCurrentUserId()), mine: true }))),
      onError
    );
  },

  /** Toate programările viitoare (panoul de admin). */
  subscribeAll(onData, onError) {
    return subscribeUpcoming(() => true, onData, onError);
  },

  /**
   * Creează rezervarea. Backendul primește un singur interval continuu pe cerere, deci dacă userul a
   * selectat două bucăți separate (10:00–11:00 și 14:00–14:30) trimitem două cereri, una după alta.
   *
   * @param {string} machineId
   * @param {Array<{ start: Date, end: Date }>} ranges Intervalele continue selectate.
   */
  async create(machineId, ranges) {
    if (!machineId || !Array.isArray(ranges) || ranges.length === 0 || !ranges.every(isValidRange)) {
      throw invalid();
    }
    const caminName = requireActiveCamin();
    return withBookingsRefresh(caminName, async () => {
      for (const range of ranges) {
        await http.post('/programari/', {
          caminName,
          machine: String(machineId),
          data: toApiDate(range.start),
          program: toApiRange(range),
        });
      }
    });
  },

  /** Studentul își anulează propria rezervare. */
  cancel: deleteBooking,

  /** Același lucru, folosit din panoul de admin. */
  remove: deleteBooking,

  /**
   * Adminul anulează rezervarea altcuiva. Motivul ajunge la student pe email și în „Rezervările mele”.
   *
   * @param {string} id
   * @param {string} reason Între 6 și 500 de caractere.
   */
  async adminCancel(id, reason) {
    const message = String(reason ?? '').trim();
    if (!id || message.length < 6 || message.length > 500) throw invalid();
    const camin = requireActiveCamin();
    return withBookingsRefresh(camin, () =>
      http.put('/programari/', { id, status: 'CANCEL', adminMessage: message })
    );
  },

  /** Eliberarea mai devreme nu există încă în backend. */
  async release() {
    throw new ApiError(501, 'NOT_SUPPORTED');
  },
};
