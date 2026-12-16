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
 * Din jumătate în jumătate de oră (30 min, 1:00, 1:30, ...), cel mult cât îi mai permite studentului limita zilnică
 * la uscătoare (setată de admin, `maxDryerSlotsPerDay`), și doar pe cele care:
 * - se termină până la închiderea spălătoriei;
 * - se termină înainte să înceapă următoarea programare de azi pe acel uscător (dacă există una, de exemplu
 *   rămasă din perioada în care uscătoarele se rezervau din timp).
 *
 * Funcțiile sunt „pure” (aceleași intrări → același rezultat, fără React, fără server), deci ușor de citit și testat.
 */
import { SLOT_MINUTES } from './settingsModel';

/** Cu cât crește sau scade durata la un click pe + / − în dialog, în minute. */
export const START_NOW_STEP = SLOT_MINUTES;

/** Cea mai lungă durată implicită, în minute (3 ore), folosită doar dacă nu primim limita căminului. */
export const START_NOW_MAX_MINUTES = 180;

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
 * @param {number} [maxMinutes] Cât mai poate folosi studentul azi la uscătoare, în minute
 *   (limita zilnică minus ce a folosit deja). `0` = și-a terminat limita, deci lista iese goală.
 * @returns {number[]} Ex. la 20:17, cu închidere la 21:00 → `[30, 60]`. Listă goală = nu se poate porni acum.
 */
export const availableDurations = (
  now,
  { openMinutes, closeMinutes },
  nextBookingStart = null,
  maxMinutes = START_NOW_MAX_MINUTES,
) => {
  const start = currentSlotStart(now);
  if (start < openMinutes || start >= closeMinutes) return [];
  const limit = nextBookingStart == null ? closeMinutes : Math.min(closeMinutes, nextBookingStart);
  const durations = [];
  for (let d = START_NOW_STEP; d <= maxMinutes && start + d <= limit; d += START_NOW_STEP) {
    durations.push(d);
  }
  return durations;
};

/**
 * Câte intervale de 30 min a folosit deja userul logat azi la uscătoare (rezervările lui active, pe orice
 * uscător, inclusiv cele terminate mai devreme azi). Așa numără și serverul.
 *
 * @param {Array<{ mine: boolean, status: string, machineId: string, start: Date, end: Date }>} bookings
 * @param {Date} day
 * @returns {number}
 */
export const dryerSlotsUsed = (bookings, day) =>
  bookings.reduce((sum, b) => {
    if (!b.mine || b.status !== 'active' || !b.machineId.startsWith('U')) return sum;
    if (b.start.toDateString() !== day.toDateString()) return sum;
    return sum + Math.round((b.end - b.start) / (SLOT_MINUTES * 60_000));
  }, 0);

/**
 * Durata ca ore și minute, ca pe un ceas.
 *
 * @param {number} minutes Ex. `90`.
 * @returns {string} Ex. `1:30`; `180` → `3:00`; `30` → `0:30`.
 */
export const formatHours = (minutes) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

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

/**
 * Durata scrisă pentru oameni: 30 → „30 min”, 60 → „1 h”, 90 → „1 h 30 min”.
 * (Spre deosebire de `formatHours`, care dă „1:30” și se confundă ușor cu o oră din zi.)
 *
 * @param {number} minutes
 * @returns {string}
 */
export const formatDuration = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours && rest) return `${hours} h ${rest} min`;
  if (hours) return `${hours} h`;
  return `${rest} min`;
};
