/**
 * @fileoverview Starea serverului, agregată de endpointul protejat pentru super admin.
 */
import { http } from './client';

export const monitorApi = {
  /** @returns {Promise<object>} Valorile de monitorizare din `MonitorResponse`. */
  getStatus: () => http.get('/monitor'),
  /**
   * Utilizatorii fiecărui cămin: câți sunt în total, câți așteaptă aprobarea și câți sunt conectați acum.
   *
   * @returns {Promise<Array<{ caminName: string, total: number, neaprobati: number, online: number }>>}
   */
  getCamine: () => http.get('/monitor/camine'),
};
