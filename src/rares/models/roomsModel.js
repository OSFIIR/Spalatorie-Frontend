/**
 * @fileoverview Regulile camerelor unui cămin: camere din intervale și camere speciale.
 *
 * DOUĂ FELURI DE CAMERE
 * - **Camerele din intervale** sunt numere: un cămin cu intervalele 1–20 și 101–120 are camerele
 *   1, 2, …, 20, 101, …, 120. Se salvează ca intervale (`{ cameraStart, cameraEnd }`), nu una câte una.
 * - **Camerele speciale** au un nume liber, adăugat separat de admin: de ex. `Mansardă`, `12A`, `Izolator`.
 *   Sunt pentru camerele care nu încap într-un interval de numere.
 *
 * Când un student își alege camera, îi arătăm ambele feluri într-o singură listă (`roomOptions`):
 * întâi numerele în ordine, apoi camerele speciale în ordine alfabetică.
 *
 * DE CE NU MAI SCRIE STUDENTUL CAMERA DE MÂNĂ?
 * Scrisă liber, aceeași cameră apare în mai multe feluri („12a”, „12 A”), iar serverul o refuză abia la
 * trimitere. Alegând din listă, valoarea e mereu exact cea salvată de admin (`matchRoom`).
 */
import { t } from '@rares/i18n/i18n';

/** O cameră din interval: 1–3 cifre. */
export const ROOM_NUMBER_RE = /^\d{1,3}$/;

/** Lungimea maximă a numelui unei camere speciale. */
export const SPECIAL_ROOM_MAX = 30;

/**
 * Numele unei camere speciale: începe cu o literă sau cifră, apoi litere (cu diacritice), cifre,
 * spații, puncte sau cratime. `\p{L}` înseamnă „orice literă”, inclusiv ă, ș, ț (de aceea flagul `u`).
 */
const SPECIAL_ROOM_RE = /^[\p{L}\d][\p{L}\d .-]*$/u;

/**
 * Transformă intervalele de camere în lista tuturor camerelor (fără dubluri, sortată).
 * Intervalele invalide sunt ignorate, ca lista să se actualizeze chiar în timp ce userul scrie.
 *
 * @param {Array<{ cameraStart: string, cameraEnd: string }>} ranges
 * @returns {number[]} Ex. `[{1,3},{10,11}]` → `[1, 2, 3, 10, 11]`.
 */
export const roomsFromRanges = (ranges) => {
  const rooms = new Set();
  (ranges ?? []).forEach(({ cameraStart, cameraEnd }) => {
    const start = String(cameraStart ?? '').trim();
    const end = String(cameraEnd ?? '').trim();
    if (!ROOM_NUMBER_RE.test(start) || !ROOM_NUMBER_RE.test(end)) return;
    if (Number(start) > Number(end)) return;
    for (let room = Number(start); room <= Number(end); room += 1) rooms.add(room);
  });
  return [...rooms].sort((a, b) => a - b);
};

/**
 * Curăță numele unei camere speciale: fără spații la capete și fără spații duble.
 *
 * @param {unknown} name
 * @returns {string} Ex. `"  Mansardă   2 "` → `"Mansardă 2"`.
 */
export const cleanSpecialRoom = (name) =>
  String(name ?? '')
    .trim()
    .replace(/\s+/g, ' ');

/**
 * Verifică numele unei camere speciale înainte să fie adăugată.
 *
 * @param {string} name Numele, deja curățat cu `cleanSpecialRoom`.
 * @param {object} context
 * @param {string[]} context.specials Camerele speciale existente (ca să nu adăugăm una de două ori).
 * @param {number[]} context.rangeRooms Camerele din intervale (o cameră specială nu poate dubla una de acolo).
 * @returns {string | null} Mesajul de eroare sau `null` dacă numele e bun.
 */
export const specialRoomError = (name, { specials, rangeRooms }) => {
  if (!name) return t('Scrie numele camerei.');
  if (name.length > SPECIAL_ROOM_MAX)
    return t('Numele camerei poate avea cel mult {max} caractere.', { max: SPECIAL_ROOM_MAX });
  if (!SPECIAL_ROOM_RE.test(name)) return t('Folosește doar litere, cifre, spații, puncte sau cratime.');
  const lower = name.toLocaleLowerCase('ro');
  if (specials.some((s) => s.toLocaleLowerCase('ro') === lower)) return t('Camera există deja în listă.');
  if (ROOM_NUMBER_RE.test(name) && rangeRooms.includes(Number(name))) {
    return t('Camera {room} e deja într-un interval.', { room: Number(name) });
  }
  return null;
};

/**
 * Lista de camere din care alege un student: numerele din intervale, apoi camerele speciale.
 *
 * @param {Array<{ cameraStart: string, cameraEnd: string }>} ranges
 * @param {string[]} specials
 * @returns {string[]} Ex. `["1", "2", "101", "Izolator", "Mansardă"]`.
 */
export const roomOptions = (ranges, specials) => {
  const numbers = roomsFromRanges(ranges).map(String);
  const taken = new Set(numbers);
  const extra = (specials ?? [])
    .map(cleanSpecialRoom)
    .filter((s) => s && !taken.has(s))
    .sort((a, b) => a.localeCompare(b, 'ro', { numeric: true }));
  return [...numbers, ...extra];
};

/**
 * Găsește în listă camera scrisă de user, ignorând literele mari/mici și zerourile din față.
 *
 * @param {string} typed Ce a scris userul (ex. `"012"`, `"mansardă"`).
 * @param {string[]} options Lista de camere (din `roomOptions`).
 * @returns {string | null} Camera exact cum e salvată (ex. `"12"`, `"Mansardă"`) sau `null` dacă nu există.
 */
export const matchRoom = (typed, options) => {
  const value = cleanSpecialRoom(typed);
  if (!value) return null;
  const normalized = ROOM_NUMBER_RE.test(value) ? String(Number(value)) : value.toLocaleLowerCase('ro');
  return options.find((option) => option.toLocaleLowerCase('ro') === normalized) ?? null;
};

/**
 * Verifică o cameră aleasă dintr-o listă.
 *
 * Dacă lista nu s-a putut încărca (`options === null`), nu blocăm userul: acceptăm orice nume plauzibil,
 * iar serverul face verificarea finală.
 *
 * @param {string} value Camera din formular.
 * @param {string[] | null} options Camerele căminului sau `null` dacă nu le avem.
 * @returns {string | null} Mesajul de eroare sau `null`.
 */
export const roomChoiceError = (value, options) => {
  const room = cleanSpecialRoom(value);
  if (!room) return t('Alege camera.');
  if (options === null) {
    return room.length <= SPECIAL_ROOM_MAX && SPECIAL_ROOM_RE.test(room) ? null : t('Camera nu este validă.');
  }
  return matchRoom(room, options) ? null : t('Alege o cameră din listă.');
};
