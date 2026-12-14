/**
 * @fileoverview Conversii între formatele folosite de server și cele din JavaScript.
 *
 * Serverul folosește:
 * - date ca text `dd/MM/yyyy` (ex. `21/11/2026`);
 * - ore ca text `HH:mm:ss` (ex. `10:30:00`);
 * - `23:59:59` pentru „sfârșitul zilei” (o oră `24:00` nu există).
 *
 * Interfața folosește obiecte `Date` și minute de la miezul nopții. Funcțiile de aici fac traducerea,
 * ca restul codului să nu se ocupe de formate.
 */
import { format } from 'date-fns';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * @param {unknown} value
 * @returns {boolean} Dacă e o dată `yyyy-MM-dd` (formatul unui `<input type="date">`).
 */
export const isIsoDate = (value) => ISO_DATE_RE.test(String(value));

/**
 * @param {Date} date
 * @returns {string} Ex. `21/11/2026`.
 */
export const toApiDate = (date) => format(date, 'dd/MM/yyyy');

/**
 * @param {string} value `2026-11-21`.
 * @returns {string} `21/11/2026`.
 */
export const isoToApiDate = (value) => {
  const [y, m, d] = String(value).split('-');
  return `${d}/${m}/${y}`;
};

/**
 * Transformă data serverului într-un `Date` la miezul nopții, ora locală.
 * Lunile în `Date` încep de la 0 (ianuarie = 0), de aici `m - 1`.
 *
 * @param {string} value `21/11/2026`.
 * @returns {Date}
 */
export const parseApiDate = (value) => {
  const [d, m, y] = String(value ?? '')
    .split('/')
    .map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
};

/**
 * @param {string} value `10:30:00` sau `10:30`.
 * @returns {number} Minute de la miezul nopții (`630`). `23:59:59` devine `1440` (sfârșitul zilei).
 */
export const timeToMinutes = (value) => {
  const [h = 0, m = 0, s = 0] = String(value ?? '')
    .split(':')
    .map(Number);
  if (h === 23 && m === 59 && s === 59) return 24 * 60;
  return h * 60 + m;
};

/**
 * @param {number} minutes Ex. `630`.
 * @returns {string} Ex. `10:30:00`. `1440` sau mai mult devine `23:59:59`.
 */
export const minutesToTime = (minutes) => {
  if (minutes >= 24 * 60) return '23:59:59';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
};

/**
 * @param {Date} date
 * @returns {string} Ora datei în formatul serverului.
 */
export const dateToTime = (date) => minutesToTime(date.getHours() * 60 + date.getMinutes());

/**
 * Construiește un `Date` dintr-o zi și un număr de minute.
 *
 * @param {Date} day Ziua (ora e ignorată).
 * @param {number} minutes Minute de la miezul nopții.
 * @returns {Date}
 */
export const atMinutes = (day, minutes) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);

/**
 * @param {{ start: Date, end: Date }} range
 * @returns {{ startTime: string, endTime: string }} Intervalul în formatul `Program` al serverului.
 */
export const toApiRange = ({ start, end }) => ({ startTime: dateToTime(start), endTime: dateToTime(end) });

/**
 * @param {unknown} email
 * @returns {string} Emailul fără spații și cu litere mici (așa îl salvează și serverul).
 */
export const normalizeEmail = (email) =>
  String(email ?? '')
    .trim()
    .toLowerCase();
