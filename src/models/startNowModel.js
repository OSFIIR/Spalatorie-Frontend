/**
 * @fileoverview Calculele pentru „Pornește acum” la uscătoare (modul „primul venit, primul servit”).
 *
 * DE CE ROTUNJIM ÎN JOS?
 * Serverul acceptă doar intervale care încep și se termină la :00 sau :30. „Acum” (de ex. 14:17) nu e pe o astfel
 * de margine, deci programarea începe la începutul intervalului care rulează (14:00). Studentul pornește uscătorul
 * imediat; cele 17 minute deja trecute din interval oricum nu mai puteau fi folosite de altcineva.
 * Serverul acceptă un interval de azi cât timp se termină DUPĂ ora curentă, deci 14:00–15:00 e valid la 14:17.
 *
 * CE DURATE OFERIM?
 * 30 min, 1 h, 1 h 30 și 2 h, dar doar pe cele care:
 * - se termină până la închiderea spălătoriei;
 * - se termină înainte să înceapă următoarea programare de azi pe acel uscător (dacă există una, de exemplu
 *   rămasă din perioada în care uscătoarele se rezervau din timp).
 *
 * Funcțiile sunt „pure” (aceleași intrări → același rezultat, fără React, fără server), deci ușor de citit și testat.
 */
import { SLOT_MINUTES } from './settingsModel';

/** Duratele oferite în dialog, în minute. */
export const START_NOW_DURATIONS = [30, 60, 90, 120];

/**
 * Minutul (de la miezul nopții) la care începe intervalul care rulează acum.
 *
 * @param {Date} now
 * @returns {number} Ex. la 14:17 → `840` (adică 14:00).
 */
export const currentSlotStart = (now) => {
  const minutes = now.getHours() * 60 + now.getMinutes();
  return minutes - (minutes % SLOT_MINUTES);
};

/**
 * Duratele care se pot alege acum.
 *
 * @param {Date} now
 * @param {{ openMinutes: number, closeMinutes: number }} settings Programul căminului, în minute.
 * @param {number | null} [nextBookingStart] Minutul la care începe următoarea programare de azi pe uscător;
 *   `null` dacă nu mai e niciuna.
 * @returns {number[]} Ex. la 20:17, cu închidere la 21:00 → `[30, 60]`. Listă goală = nu se poate porni acum.
 */
export const availableDurations = (now, { openMinutes, closeMinutes }, nextBookingStart = null) => {
  const start = currentSlotStart(now);
  if (start < openMinutes || start >= closeMinutes) return [];
  const limit = nextBookingStart == null ? closeMinutes : Math.min(closeMinutes, nextBookingStart);
  return START_NOW_DURATIONS.filter((duration) => start + duration <= limit);
};

/**
 * Intervalul de trimis la `bookingsApi.create` pentru durata aleasă.
 *
 * @param {Date} now
 * @param {number} duration Minute.
 * @returns {{ start: Date, end: Date }}
 */
export const startNowRange = (now, duration) => {
  const start = currentSlotStart(now);
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return {
    start: new Date(day.getTime() + start * 60_000),
    end: new Date(day.getTime() + (start + duration) * 60_000),
  };
};

/**
 * Formatează secundele rămase ca ceas: `47:05`, sau `1:02:09` peste o oră.
 *
 * @param {number} totalSeconds
 * @returns {string}
 */
export const formatCountdown = (totalSeconds) => {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const mm = String(m).padStart(h > 0 ? 2 : 1, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};
