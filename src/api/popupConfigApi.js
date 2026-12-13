/**
 * @fileoverview Pop-up-urile arătate studenților după rezervare.
 *
 * Pot exista mai multe pop-up-uri, fiecare cu perioada lui (`interval`), dar perioadele nu au voie să se
 * suprapună: serverul refuză un pop-up nou care atinge o zi deja ocupată (`ExistentPopup`). Astfel, în orice
 * zi e cel mult un pop-up.
 *
 * Un pop-up de la server arată așa:
 * `{ id, titlu, html, everyN, active, interval: { dateStart, dateEnd }, addedBy: { numeComplet, email, ... } }`.
 * - `html` e codul afișat studenților. Poate fi un șablon din `popups/registry.js` transformat în HTML, sau
 *   codul scris direct de cine a creat pop-up-ul;
 * - datele din `interval` circulă în formatul serverului, `zz/ll/aaaa` (ex. `06/12/2026`).
 *
 * CINE CE POATE (serverul decide; aici doar trimitem cererile)
 * - `create` (PUT): super adminul și super adminul acordat. Ce creează super adminul acordat pornește oprit;
 * - `update` (PATCH): modifică un pop-up existent. Doar super adminul are voie să trimită `active`;
 *   dacă super adminul acordat îl trimite, serverul răspunde `NoPermission`, deci pentru el nu-l punem deloc;
 * - `remove` (DELETE): ștergerea.
 */
import { http } from './client';

/**
 * Transformă data din câmpul `<input type="date">` (`2026-12-06`) în formatul serverului (`06/12/2026`).
 *
 * @param {string} isoDate
 * @returns {string}
 */
export const toServerDate = (isoDate) => {
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
};

/**
 * Transformă data de la server (`06/12/2026`) într-un obiect `Date`, ca să o putem compara și afișa.
 *
 * @param {string} serverDate
 * @returns {Date}
 */
export const fromServerDate = (serverDate) => {
  const [d, m, y] = serverDate.split('/').map(Number);
  return new Date(y, m - 1, d);
};

export const popupConfigApi = {
  /** @returns {Promise<object[]>} Toate pop-up-urile, în ordinea în care le dă serverul. */
  async list() {
    const list = await http.get('/popup');
    return Array.isArray(list) ? list : [];
  },

  /**
   * Adaugă un pop-up nou. Starea (`active`) o decide serverul după rolul tău.
   *
   * @param {{ titlu: string, html: string, everyN: number, interval: { dateStart: string, dateEnd: string } }} popup
   *   Datele din `interval` deja în formatul serverului.
   * @returns {Promise<object>} Pop-up-ul salvat (cu `id`).
   * @throws {import('./client').ApiError} `ExistentPopup` dacă perioada se suprapune cu altă perioadă.
   */
  create: (popup) => http.put('/popup', popup),

  /**
   * Modifică un pop-up existent.
   *
   * @param {{ id: number, titlu: string, html: string, everyN: number,
   *   interval: { dateStart: string, dateEnd: string }, active?: boolean }} popup
   *   Fără `active` când trimite un super admin acordat.
   * @returns {Promise<object>} Pop-up-ul modificat.
   */
  update: (popup) => http.patch('/popup', popup),

  /**
   * @param {number} id
   * Super adminul poate șterge orice pop-up; super adminul acordat doar pop-up-urile create de el.
   * @returns {Promise<boolean>}
   */
  remove: (id) => http.delete(`/popup/${id}`),
};
