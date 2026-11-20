/**
 * @fileoverview Serviciul pentru mașini de spălat și uscătoare.
 *
 * Backendul nu are un tabel separat de mașini: căminul spune doar câte are (`nrMasini`, `nrUscatoare`).
 * Aici transformăm aceste numere într-o listă pe care o poate desena interfața:
 * `nrMasini = 3` → M1, M2, M3. Id-urile `M<n>` și `U<n>` sunt aceleași pe care le folosește backendul
 * în programări.
 */
import { ApiError } from './errors';
import { MAX_MACHINES } from '@/config/features';
import { subscribeActiveCamin, updateActiveCamin } from './caminApi';

/**
 * @param {unknown} count
 * @returns {number[]} `[1, 2, ..., count]`.
 */
const range = (count) => Array.from({ length: Math.max(0, Number(count) || 0) }, (_, i) => i + 1);

/**
 * @typedef {object} Machine
 * @property {string} id `M1`, `U2`...
 * @property {string} name Numele afișat („Mașina 1”, „Uscător 2”).
 * @property {'washer' | 'dryer'} type
 * @property {boolean} enabled
 */

/**
 * @param {object} camin `CaminResponse`.
 * @returns {Machine[]}
 */
const toMachines = (camin) => [
  ...range(camin?.nrMasini).map((n) => ({ id: `M${n}`, name: `Mașina ${n}`, type: 'washer', enabled: true })),
  ...range(camin?.nrUscatoare).map((n) => ({ id: `U${n}`, name: `Uscător ${n}`, type: 'dryer', enabled: true })),
];

/**
 * @param {number} value
 * @param {number} min
 * @returns {boolean} Dacă e un număr întreg între `min` și `MAX_MACHINES`.
 */
const isValidCount = (value, min) => Number.isInteger(value) && value >= min && value <= MAX_MACHINES;

export const machinesApi = {
  /**
   * Abonare la lista de mașini a căminului activ.
   *
   * @param {(machines: Machine[]) => void} onData
   * @param {(error: unknown) => void} [onError]
   * @returns {() => void}
   */
  subscribe(onData, onError) {
    return subscribeActiveCamin((camin) => onData(toMachines(camin)), onError);
  },

  /** Oprirea unei mașini individuale nu există încă în backend. */
  async setEnabled() {
    throw new ApiError(501, 'NOT_SUPPORTED');
  },

  /**
   * Schimbă câte mașini și uscătoare are căminul (din panoul de admin).
   *
   * @param {number} washerCount Cel puțin 1.
   * @param {number} dryerCount Cel puțin 0.
   */
  async syncCounts(washerCount, dryerCount) {
    if (!isValidCount(washerCount, 1) || !isValidCount(dryerCount, 0)) {
      throw new ApiError(422, 'INVALID_REQUEST');
    }
    await updateActiveCamin({ nrMasini: washerCount, nrUscatoare: dryerCount });
  },
};
