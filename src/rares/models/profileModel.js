/**
 * @fileoverview Regulile datelor de profil: câmpuri, curățare și validare.
 *
 * Folosit de înregistrare, de pagina de profil și de crearea căminului (datele adminului).
 * Regulile sunt aceleași ca în backend (ex. telefon de 10 cifre), ca userul să afle de greșeală
 * înainte să trimită formularul.
 *
 * Camera e un caz aparte: se alege dintr-o listă (`RoomPicker`), deci aici verificăm doar că e aleasă
 * și că arată a cameră (`roomChoiceError` din `models/roomsModel.js`). Fiecare pagină verifică apoi
 * că e chiar din lista căminului, pentru că doar pagina știe ce cămin e ales.
 */
import { roomChoiceError } from '@rares/models/roomsModel';
import { t } from '@rares/i18n/i18n';

/**
 * Câmpurile formularului de profil, în ordinea afișării.
 * `autoComplete` ajută browserul să completeze singur (nume, email, telefon).
 */
export const PROFILE_FIELDS = [
  { key: 'lastName', label: 'Nume', autoComplete: 'family-name' },
  { key: 'firstName', label: 'Prenume', autoComplete: 'given-name' },
  // Fără `inputMode: 'numeric'`: camera poate fi și una specială, cu litere (ex. `12A`, `Mansardă`).
  { key: 'room', label: 'Cameră', autoComplete: 'off' },
  { key: 'phone', label: 'Telefon', type: 'tel', autoComplete: 'tel' },
  { key: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
];

/** Valorile de pornire ale unui formular de profil gol. */
export const EMPTY_PROFILE = { lastName: '', firstName: '', email: '', phone: '', room: '' };

/** Lungimea minimă a parolei (aceeași ca în backend). */
export const PASSWORD_MIN_LENGTH = 8;

/**
 * Lungimea maximă a parolei (aceeași ca în backend).
 *
 * DE CE EXISTĂ UN MAXIM?
 * Backendul salvează parola cu BCrypt, iar BCrypt folosește doar primii 72 de bytes. O parolă mai lungă
 * ar fi refuzată de server, deci o oprim de aici cu un mesaj clar.
 */
export const PASSWORD_MAX_LENGTH = 72;

/** Expresie regulată simplă pentru email: ceva@ceva.ceva, fără spații. */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Exact 10 cifre (ex. 0712345678). */
const PHONE_RE = /^\d{10}$/;
/** Litere (inclusiv diacritice românești), spații, cratimă, apostrof. */
const NAME_RE = /^[a-zA-ZĂÂÎȘȚăâîșț\s\-']+$/;

/**
 * Înlocuiește diacriticele vechi cu sedilă (ş, ţ), folosite de unele tastaturi,
 * cu cele corecte cu virgulă (ș, ț). Altfel același nume ar apărea scris în două feluri.
 *
 * @param {unknown} value
 * @returns {string}
 */
const fixDiacritics = (value) =>
  String(value ?? '')
    .replace(/ş/g, 'ș')
    .replace(/Ş/g, 'Ș')
    .replace(/ţ/g, 'ț')
    .replace(/Ţ/g, 'Ț');

/**
 * Normalizează un număr de telefon: scoate spații, puncte, cratime și transformă `+40` în `0`.
 *
 * @param {unknown} phone Ex. `+40 712-345.678`.
 * @returns {string} Ex. `0712345678`.
 */
export const cleanPhone = (phone) =>
  String(phone ?? '')
    .replace(/[\s.-]/g, '')
    .replace(/^\+40/, '0');

/**
 * Curăță toate câmpurile: spații în plus, diacritice, email cu litere mici.
 *
 * @param {Record<string, unknown>} values
 * @returns {{ lastName: string, firstName: string, email: string, phone: string, room: string }}
 */
export const cleanProfile = (values) => ({
  lastName: fixDiacritics(values.lastName).trim().replace(/\s+/g, ' '),
  firstName: fixDiacritics(values.firstName).trim().replace(/\s+/g, ' '),
  email: String(values.email ?? '')
    .trim()
    .toLowerCase(),
  phone: cleanPhone(values.phone),
  room: String(values.room ?? '')
    .trim()
    .replace(/\s+/g, ' '),
});

/**
 * Verifică datele de profil.
 *
 * @param {Record<string, unknown>} values
 * @returns {Record<string, string>} Erorile pe câmp (ex. `{ phone: 'Numărul...' }`). Obiect gol = valid.
 */
export const validateProfile = (values) => {
  const v = cleanProfile(values);
  const errors = {};

  if (!v.lastName) errors.lastName = t('Introdu numele.');
  else if (/\s/.test(v.lastName)) errors.lastName = t('Folosește cratimă pentru numele compuse.');
  else if (!NAME_RE.test(v.lastName)) errors.lastName = t('Numele poate conține doar litere, cratime sau apostrof.');

  if (!v.firstName) errors.firstName = t('Introdu prenumele.');
  else if (!NAME_RE.test(v.firstName)) errors.firstName = t('Prenumele poate conține doar litere, spații sau cratime.');

  if (v.lastName.length + v.firstName.length + 1 > 100) errors.firstName = t('Numele complet este prea lung.');

  if (!EMAIL_RE.test(v.email)) errors.email = t('Adresa de email nu este validă.');

  if (!PHONE_RE.test(v.phone)) errors.phone = t('Numărul de telefon trebuie să aibă 10 cifre.');

  // Fără listă (`null`): doar că e completată și arată a cameră. Lista o verifică pagina (`roomChoiceError`).
  const roomError = roomChoiceError(v.room, null);
  if (roomError) errors.room = roomError;

  return errors;
};

/**
 * Verifică parola și confirmarea ei.
 *
 * @param {string} password
 * @param {string} confirm
 * @returns {Record<string, string>} Erorile pe câmp.
 */
export const validatePassword = (password, confirm) => {
  const errors = {};
  const length = String(password ?? '').length;
  if (length < PASSWORD_MIN_LENGTH || length > PASSWORD_MAX_LENGTH) {
    errors.password = t('Parola trebuie să aibă între {min} și {max} de caractere.', {
      min: PASSWORD_MIN_LENGTH,
      max: PASSWORD_MAX_LENGTH,
    });
  }
  if (password !== confirm) errors.passwordConfirm = t('Parolele nu coincid.');
  return errors;
};
