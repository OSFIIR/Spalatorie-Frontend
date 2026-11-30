/**
 * @fileoverview Serviciul pentru contorul de emailuri: câte emailuri a trimis căminul azi și de ce au picat.
 *
 * DE CE EXISTĂ?
 * Fiecare cămin trimite emailurile (confirmări, anulări, anunțuri) de pe propriul cont Gmail, iar Google
 * limitează câți destinatari poate primi un cont pe zi (~500 pentru Gmail obișnuit). Peste limită, Google
 * refuză trimiterea până a doua zi. Fără contor, nimeni nu observă: studenții doar nu mai primesc emailuri.
 * Cardul din panoul de admin arată consumul și ultima eroare, ca adminul să știe ce se întâmplă.
 *
 * DE UNDE VIN DATELE
 * `GET /camin/{cămin}/email-usage` (doar adminul căminului sau super adminul). Serverul trimite:
 * `{ caminName, sent, failed, dailyLimit, lastError, lastErrorAt, lastWeek: [{ data, sent, failed }] }`,
 * cu datele în formatul `dd/MM/yyyy`.
 *
 * DE CE NU E „LIVE” (prin WebSocket), CA PROGRAMĂRILE?
 * Cifrele contează la nivel de zeci sau sute, nu de secundă. Cardul le cere din nou o dată pe minut;
 * un mesaj live pentru fiecare email trimis ar fi doar trafic în plus.
 */
import { http } from './client';
import { requireActiveCamin } from '@/context/sessionStore';

const encode = encodeURIComponent;

/**
 * `30/11/2026` → `2026-11-30` (formatul ușor de comparat și de sortat ca text).
 *
 * @param {unknown} value
 * @returns {string}
 */
const apiDateToIso = (value) => {
  const [d, m, y] = String(value ?? '').split(' ')[0].split('/');
  return y && m && d ? `${y}-${m}-${d}` : '';
};

/**
 * @typedef {object} EmailUsageDay
 * @property {string} date Ziua, `yyyy-MM-dd`.
 * @property {number} sent Destinatari care au primit emailul.
 * @property {number} failed Destinatari pentru care trimiterea a eșuat.
 */

/**
 * @typedef {object} EmailUsage
 * @property {number} sent Destinatari azi.
 * @property {number} failed Eșecuri azi.
 * @property {number} dailyLimit Limita zilnică setată pe server (ex. 500).
 * @property {string | null} lastError Ultima eroare, deja tradusă în română de server; `null` = nicio eroare azi.
 * @property {string | null} lastErrorAt Când a apărut, ex. `30/11/2026 14:02`.
 * @property {EmailUsageDay[]} lastWeek Zilele cu emailuri din ultimele 7 (zilele fără emailuri lipsesc).
 */

/**
 * Transformă răspunsul serverului în formatul interfeței.
 *
 * `sent ?? send`: în backend câmpul se poate numi `send` sau `sent`; acceptăm ambele, ca o redenumire
 * în backend să nu strice cardul.
 *
 * @param {object | null} body
 * @returns {EmailUsage}
 */
const toEmailUsage = (body) => ({
  sent: Number(body?.sent ?? body?.send ?? 0),
  failed: Number(body?.failed ?? 0),
  dailyLimit: Math.max(1, Number(body?.dailyLimit) || 500),
  lastError: body?.lastError ? String(body.lastError) : null,
  lastErrorAt: body?.lastErrorAt ? String(body.lastErrorAt) : null,
  lastWeek: (Array.isArray(body?.lastWeek) ? body.lastWeek : []).map((day) => ({
    date: apiDateToIso(day.data),
    sent: Number(day.sent ?? day.send ?? 0),
    failed: Number(day.failed ?? 0),
  })),
});

export const emailUsageApi = {
  /**
   * Consumul de emailuri al căminului activ.
   *
   * @returns {Promise<EmailUsage>}
   * @throws {ApiError} `NoPermission` dacă userul nu e adminul căminului sau super admin.
   */
  async forActiveCamin() {
    const camin = requireActiveCamin();
    return toEmailUsage(await http.get(`/camin/${encode(camin)}/email-usage`));
  },
};
