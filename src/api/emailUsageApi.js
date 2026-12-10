/**
 * @fileoverview Emailurile trimise azi de fiecare cămin (contorul Gmail), pentru cardurile de cămine.
 *
 * DE CE?
 * Fiecare cămin trimite emailurile de pe propriul cont Gmail, iar Google limitează câți destinatari pot primi
 * emailuri pe zi de la un cont. Super adminul vede aici, pe fiecare card, cât a consumat căminul azi și dacă
 * i-au picat emailuri (de exemplu pentru că parola de aplicație Gmail a fost ștearsă).
 *
 * DE UNDE VIN DATELE
 * `GET /camin/email-usage/today` (doar super admin): o listă cu câte un element pentru fiecare cămin care a
 * trimis cel puțin un email azi. Căminele care n-au trimis nimic lipsesc din listă; pe card apar cu 0.
 */
import { http } from './client';

/**
 * @typedef {object} EmailUsageToday
 * @property {number} sent Destinatari care au primit emailuri azi.
 * @property {number} failed Destinatari pentru care trimiterea a eșuat azi.
 * @property {number} dailyLimit Limita zilnică setată pe server.
 * @property {string | null} lastError Ultima eroare, tradusă în română de server.
 * @property {string | null} lastErrorAt Când a apărut, ex. `30/11/2026 14:02`.
 */

export const emailUsageApi = {
  /**
   * Consumul de azi, pe cămine.
   *
   * `sent ?? send`: în backend câmpul se poate numi `send` sau `sent`; acceptăm ambele.
   *
   * @returns {Promise<Record<string, EmailUsageToday>>} Cămin → cifrele lui (ex. `{ P20: { sent: 312, ... } }`).
   */
  async today() {
    const list = await http.get('/camin/email-usage/today');
    const byCamin = {};
    (Array.isArray(list) ? list : []).forEach((u) => {
      byCamin[u.caminName] = {
        sent: Number(u.sent ?? u.send ?? 0),
        failed: Number(u.failed ?? 0),
        dailyLimit: Math.max(1, Number(u.dailyLimit) || 500),
        lastError: u.lastError ? String(u.lastError) : null,
        lastErrorAt: u.lastErrorAt ? String(u.lastErrorAt) : null,
      };
    });
    return byCamin;
  },
};
