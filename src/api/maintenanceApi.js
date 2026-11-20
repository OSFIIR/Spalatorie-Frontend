/**
 * @fileoverview Serviciul pentru mentenanțe (perioade în care o mașină nu poate fi rezervată).
 *
 * Adminul alege una sau mai multe mașini, un interval de zile și un interval orar (același în fiecare zi),
 * plus un motiv. Opțional, toți studenții căminului primesc email. Programările care se suprapun rămân,
 * iar backendul refuză doar programări noi peste mentenanță.
 *
 * Listarea mentenanțelor nu există încă în backend, de aceea abonamentele întorc listă goală.
 */
import { http } from './client';
import { ApiError } from './errors';
import { invalidate } from '@/live/cache';
import { isBookingsKey } from '@/live/keys';
import { requireActiveCamin } from '@/context/sessionStore';
import { isIsoDate, isoToApiDate, minutesToTime } from '@/utils/apiFormat';

/**
 * @param {(list: []) => void} onData
 * @returns {() => void}
 */
const emptySubscription = (onData) => {
  queueMicrotask(() => onData([]));
  return () => {};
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

export const maintenanceApi = {
  /** Lista tuturor mentenanțelor (încă neimplementată în backend). */
  subscribeAll: emptySubscription,

  /** Mentenanțele unei mașini (încă neimplementate în backend). */
  subscribeMachine(machineId, onData) {
    return emptySubscription(onData);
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
  async create({ machineIds, startDate, endDate, startMinutes, endMinutes, motiv, sendEmail }) {
    const input = {
      machines: Array.isArray(machineIds) ? machineIds.map(String) : [],
      startDate,
      endDate,
      startMinutes,
      endMinutes,
      reason: String(motiv ?? '').trim(),
    };
    if (!isValid(input)) throw new ApiError(422, 'INVALID_REQUEST');

    const caminName = requireActiveCamin();
    try {
      return await http.post('/mentenante/', {
        caminName,
        machines: input.machines,
        interval: { dateStart: isoToApiDate(startDate), dateEnd: isoToApiDate(endDate) },
        program: { startTime: minutesToTime(startMinutes), endTime: minutesToTime(endMinutes) },
        motiv: input.reason,
        sendEmail: Boolean(sendEmail),
      });
    } finally {
      await invalidate(isBookingsKey(caminName));
    }
  },

  /** Ștergerea unei mentenanțe (încă neimplementată în backend). */
  async remove() {
    throw new ApiError(501, 'NOT_SUPPORTED');
  },
};
