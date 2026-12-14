/**
 * @fileoverview Constante și funcții „pure” ale panoului de admin (fără React, fără server).
 *
 * Le folosesc mai multe secțiuni și hook-uri, de aceea stau într-un fișier separat.
 */
import { SLOT_MINUTES } from '@rares/models/settingsModel';

/** Orele posibile de deschidere: 00:00, 00:30, ... 23:30 (în minute). */
export const OPEN_OPTIONS = Array.from({ length: (24 * 60) / SLOT_MINUTES }, (_, i) => i * SLOT_MINUTES);
/** Orele posibile de închidere: 00:30 ... 24:00 (mereu după o oră de deschidere). */
export const CLOSE_OPTIONS = OPEN_OPTIONS.map((m) => m + SLOT_MINUTES);

/**
 * @param {string} iso `2026-11-21`.
 * @returns {string} `21/11/2026`.
 */
export const formatIsoDateRo = (iso) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

/**
 * @param {string} startDate ISO.
 * @param {string} [endDate] ISO; dacă lipsește sau e aceeași zi, afișăm o singură dată.
 * @returns {string} Ex. „21/11/2026 - 23/11/2026”.
 */
export const formatMaintDateRange = (startDate, endDate) => {
  const startLabel = formatIsoDateRo(startDate);
  if (!endDate || endDate === startDate) return startLabel;
  return `${startLabel} - ${formatIsoDateRo(endDate)}`;
};

/**
 * Grupează orele selectate pentru mentenanță în intervale continue.
 * Ex. [600, 630, 660] (10:00, 10:30, 11:00) → [{ startMinutes: 600, endMinutes: 690 }].
 *
 * @param {number[]} selectedTimes Orele bifate, în minute.
 * @param {number} closeMinutes Ora de închidere a spălătoriei.
 * @returns {Array<{ startMinutes: number, endMinutes: number }>}
 */
export const buildMaintenanceRanges = (selectedTimes, closeMinutes) => {
  if (!Array.isArray(selectedTimes) || selectedTimes.length === 0) return [];
  const sorted = [...new Set(selectedTimes)].sort((a, b) => a - b);
  const groups = [];

  sorted.forEach((t) => {
    const last = groups[groups.length - 1];
    if (last && t === last[last.length - 1] + SLOT_MINUTES) {
      last.push(t);
    } else {
      groups.push([t]);
    }
  });

  return groups.map((g) => {
    const first = g[0];
    const last = g[g.length - 1];
    if (g.length > 1 && last === closeMinutes) {
      return { startMinutes: first, endMinutes: closeMinutes };
    }
    if (g.length === 1 && first === closeMinutes) {
      return {
        startMinutes: Math.max(0, closeMinutes - SLOT_MINUTES),
        endMinutes: closeMinutes,
      };
    }
    return {
      startMinutes: first,
      endMinutes: Math.min(24 * 60, last + SLOT_MINUTES),
    };
  });
};

/** Titlul afișat sus, pentru fiecare secțiune a panoului. */
export const SECTION_TITLES = {
  dashboard: 'Panou de control',
  bookings: 'Management programări',
  machines: 'Mașini & mentenanță',
  users: 'Utilizatori & acces',
  settings: 'Configurare sistem',
};

/**
 * Partea din adresă pentru fiecare secțiune a panoului. Dashboard-ul e chiar `/admin`.
 *
 * DE CE ADRESE ȘI NU DOAR O STARE ÎN MEMORIE?
 * Cu adrese (`/admin/setari`, `/admin/programari/anulate`) merg butonul „Înapoi” din browser, refresh-ul
 * (rămâi în aceeași secțiune) și link-urile trimise altcuiva. Secțiunea activă se citește din adresă,
 * iar „schimbarea secțiunii” înseamnă doar navigare la altă adresă.
 */
export const SECTION_PATHS = {
  dashboard: '',
  machines: 'masini',
  bookings: 'programari',
  users: 'utilizatori',
  settings: 'setari',
};

/**
 * Paginile secțiunii „Setări” și partea lor din adresă (`/admin/setari/camere`).
 * „Configurare” e chiar `/admin/setari`, ca adresa veche să ducă în același loc.
 *
 * - `config`: regulile de programare, programul, numărul de mașini, limitele, uscătoarele;
 * - `camin`: emailul de pe care pleacă emailurile căminului și parola lui;
 * - `rooms`: locurile dintr-o cameră, intervalele de camere și camerele speciale;
 * - `documents`: regulamentele (documentele) pe care le văd studenții.
 */
export const SETTINGS_TAB_PATHS = {
  config: '',
  camin: 'camin',
  rooms: 'camere',
  documents: 'regulamente',
};

/** Titlul din bara de sus pentru fiecare pagină din „Setări”. */
export const SETTINGS_TAB_TITLES = {
  config: 'Configurare',
  camin: 'Datele căminului',
  rooms: 'Camere',
  documents: 'Regulamente',
};

/** Partea din adresă pentru fiecare filtru al secțiunii „Programări” (`/admin/programari/viitoare`). */
export const BOOKING_FILTER_PATHS = {
  all: '',
  in_progress: 'in-curs',
  upcoming: 'viitoare',
  completed: 'finalizate',
  cancelled: 'anulate',
};

/**
 * Cheia (ex. `settings`) care are în adresă partea dată (ex. `setari`).
 *
 * @param {Record<string, string>} paths `SECTION_PATHS` sau `BOOKING_FILTER_PATHS`.
 * @param {string} part Bucata din adresă.
 * @returns {string | null} Cheia, sau `null` dacă adresa nu există (de ex. `/admin/ceva-gresit`).
 */
export const keyForPath = (paths, part) => Object.keys(paths).find((key) => paths[key] === part) ?? null;

/**
 * Adresa unei secțiuni și, la „Programări” sau „Setări”, a unei subpagini.
 *
 * @param {keyof typeof SECTION_PATHS} section
 * @param {string | null} [sub] Filtrul de programări (`BOOKING_FILTER_PATHS`) sau pagina din setări
 *   (`SETTINGS_TAB_PATHS`).
 * @returns {string} Ex. `adminPath('bookings', 'cancelled')` → `/admin/programari/anulate`,
 *   `adminPath('settings', 'rooms')` → `/admin/setari/camere`.
 */
export const adminPath = (section, sub = null) => {
  const parts = ['/admin', SECTION_PATHS[section]];
  if (section === 'bookings' && sub) parts.push(BOOKING_FILTER_PATHS[sub]);
  if (section === 'settings' && sub) parts.push(SETTINGS_TAB_PATHS[sub]);
  return parts.filter(Boolean).join('/');
};
