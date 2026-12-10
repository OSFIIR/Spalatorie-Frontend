/**
 * @fileoverview Utilizatorii care au acceptat să primească emailuri (`emailing = true`).
 *
 * DE UNDE VIN DATELE
 * `GET /auth/emailing` (doar pentru super admin) dă lista tuturor acestor utilizatori, din toate
 * căminele, deja sortată după cămin și email. Gruparea pe cămine se face în pagină (`EmailingPage`),
 * ca aceeași listă să poată fi arătată și grupată, și simplă, fără o a doua cerere.
 */
import { http } from './client';

export const emailingApi = {
  /**
   * @returns {Promise<Array<{ email: string, numeComplet: string, camin: string }>>}
   */
  list: () => http.get('/auth/emailing'),
};
