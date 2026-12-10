/**
 * @fileoverview Curățarea automată a datelor vechi (programări și mentenanțe).
 *
 * Backendul rulează o dată pe săptămână, în ziua și la ora alese aici, și șterge tot ce e strict înainte de
 * ziua curentă. Ziua de azi și viitorul nu sunt atinse niciodată.
 *
 * Configurația (`CleanUp` din backend):
 * `{ enabled, dayOfWeek: 'MONDAY' | ... | 'SUNDAY', hour: 0-23, lastRunAt, lastDeletedProgramari, lastDeletedMentenante }`.
 */
import { http } from './client';

export const cleanupApi = {
  /** @returns {Promise<object>} Configurația curentă. */
  get: () => http.get('/cleanup'),

  /**
   * @param {{ enabled: boolean, dayOfWeek: string, hour: number }} config
   * @returns {Promise<object>} Configurația salvată.
   */
  save: (config) => http.put('/cleanup', config),

  /** Rulează curățarea acum, indiferent de zi și oră. @returns {Promise<object>} Configurația, cu rezultatul rulării. */
  runNow: () => http.post('/cleanup/run'),
};
