/**
 * @fileoverview Căminele, pentru pagina de carduri.
 *
 * Super adminul poate citi detaliile oricărui cămin (inclusiv inactiv), le poate activa/dezactiva, iar
 * `adminUrl` construiește adresa care deschide aplicația principală direct în acel cămin (`?camin=P20`).
 */
import { MAIN_APP_URL } from '@/config/env';
import { http } from './client';

export const caminApi = {
  /**
   * @returns {Promise<string[]>} Numele căminelor, sortate natural (P2 înainte de P10).
   */
  async names() {
    const list = await http.get('/camin/all');
    return Array.isArray(list) ? [...list].sort((a, b) => a.localeCompare(b, 'ro', { numeric: true })) : [];
  },

  /**
   * @param {string} name
   * @returns {Promise<object>} `CaminResponse`: id, mașini, uscătoare, program, limite, `isActive`.
   */
  details(name) {
    return http.get(`/camin/${encodeURIComponent(name)}`);
  },

  /**
   * Activează sau dezactivează un cămin.
   *
   * Backendul primește modificările căminului ca `multipart/form-data` (o parte `camin` cu JSON-ul, plus
   * eventuale fișiere), aceeași formă folosită și la editarea din panoul de admin. Trimitem doar `id` și
   * `isActive`; restul câmpurilor rămân neschimbate.
   *
   * @param {string} id Id-ul căminului (din `details`).
   * @param {boolean} isActive
   * @returns {Promise<object>} Căminul actualizat.
   */
  setActive(id, isActive) {
    const form = new FormData();
    form.append('camin', new Blob([JSON.stringify({ id, isActive })], { type: 'application/json' }));
    return http.put('/camin/', form);
  },

  /**
   * Șterge definitiv un cămin (`DELETE /camin/{name}`).
   *
   * Serverul șterge căminul, camerele, documentele, programările și mentenanțele lui. Studenții și
   * adminii căminului își păstrează contul, dar sunt delogați; la următorul login aplicația îi trimite
   * în profil, să-și aleagă alt cămin.
   *
   * @param {string} name Numele căminului, de ex. `P4`.
   * @returns {Promise<boolean>}
   */
  remove(name) {
    return http.delete(`/camin/${encodeURIComponent(name)}`);
  },

  /**
   * @param {string} name
   * @returns {string} Link către aplicația principală, în acel cămin.
   */
  adminUrl(name) {
    return `${MAIN_APP_URL}/?camin=${encodeURIComponent(name)}`;
  },
};
