/**
 * @fileoverview Traducerea aplicației: română (implicit) și engleză.
 *
 * CUM FUNCȚIONEAZĂ, PE SCURT
 * În cod scriem textele tot în română, dar le trecem prin `t(...)`:
 *
 *   <h1>{t('Rezervările mele')}</h1>
 *
 * - Dacă limba aleasă e română, `t` întoarce textul exact cum l-a primit.
 * - Dacă e engleză, `t` caută textul românesc în dicționarul din `en.js` și întoarce traducerea.
 *   Un text care lipsește din dicționar rămâne în română (nu crapă nimic, doar nu e tradus încă).
 *
 * De ce textul românesc e chiar „cheia”: codul rămâne ușor de citit (vezi direct ce scrie pe ecran)
 * și nu trebuie inventat un nume pentru fiecare frază.
 *
 * TEXTE CU VALORI ÎN ELE
 * Părțile care se schimbă se scriu între acolade și se dau separat:
 *
 *   t('Ocupat de {name}', { name: 'Ana' })   // → „Ocupat de Ana” / „Taken by Ana”
 *
 * UNDE SE ȚINE LIMBA
 * Într-o variabilă a acestui fișier (`language`), salvată și în `localStorage`, ca alegerea
 * să rămână și după ce închizi browserul. Prima dată e mereu română.
 *
 * CUM SE REDESENEAZĂ PAGINA
 * `t` e o funcție simplă, nu un hook, deci merge și în fișiere care nu sunt componente
 * (mesajele de eroare din `api/errors.js`, modelele). Când se schimbă limba, `App.jsx`
 * redesenează de la zero paginile (le pune o `key` nouă), așa că fiecare `t(...)` rulează din nou.
 * Datele deja încărcate (programări, mașini) stau în provideri, mai sus, și nu se cer din nou.
 */
import { useSyncExternalStore } from 'react';
import { enUS, ro } from 'date-fns/locale';

/** Limbile pe care le știm, în ordinea din meniu. */
export const LANGUAGES = /** @type {const} */ (['ro', 'en']);

/** @typedef {'ro' | 'en'} Language */

const STORAGE_KEY = 'language';
const DEFAULT_LANGUAGE = 'ro';

/**
 * Dicționarele; română n-are nevoie de unul. Cel englez e mare și majoritatea userilor nu-l folosesc, deci
 * se descarcă separat, doar când e nevoie (`loadDictionary`).
 *
 * @type {Record<Language, Record<string, string> | null>}
 */
const DICTIONARIES = { ro: {}, en: null };

/**
 * Descarcă dicționarul unei limbi, dacă nu e deja în memorie.
 *
 * @param {Language} lang
 */
async function loadDictionary(lang) {
  if (!DICTIONARIES[lang]) DICTIONARIES[lang] = (await import('./en')).default;
}

/** @returns {Language} Limba salvată, sau română dacă nu e salvată (ori e ceva necunoscut). */
function readStoredLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return LANGUAGES.includes(saved) ? saved : DEFAULT_LANGUAGE;
  } catch {
    // localStorage poate fi blocat (ex. navigare privată în unele browsere): rămânem pe română.
    return DEFAULT_LANGUAGE;
  }
}

/** @type {Language} */
let language = readStoredLanguage();
/** Funcțiile care vor să afle când se schimbă limba (le adaugă `useSyncExternalStore`). */
const listeners = new Set();

/** Spune browserului și cititoarelor de ecran în ce limbă e pagina (`<html lang="...">`). */
function syncHtmlLang() {
  if (typeof document !== 'undefined') document.documentElement.lang = language;
}
syncHtmlLang();

/** @returns {Language} Limba curentă. */
export function getLanguage() {
  return language;
}

/**
 * Pregătește limba salvată înainte de prima desenare a aplicației (o cheamă `main.jsx`).
 * Dacă dicționarul nu se poate descărca, aplicația pornește în română, nu rămâne goală.
 *
 * @returns {Promise<void>}
 */
export async function initLanguage() {
  try {
    await loadDictionary(language);
  } catch {
    language = DEFAULT_LANGUAGE;
    syncHtmlLang();
  }
}

/**
 * Schimbă limba, o salvează și anunță componentele care ascultă (prin `useLanguage`).
 *
 * @param {Language} next
 */
export async function setLanguage(next) {
  if (!LANGUAGES.includes(next) || next === language) return;
  try {
    await loadDictionary(next);
  } catch {
    // Fără internet nu avem traducerile: rămânem pe limba curentă.
    return;
  }
  language = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Dacă nu putem salva, limba se schimbă doar până la reîncărcarea paginii.
  }
  syncHtmlLang();
  listeners.forEach((listener) => listener());
}

/**
 * Traduce un text scris în română în limba curentă.
 *
 * @param {string} text Textul românesc (e și cheia din dicționar).
 * @param {Record<string, string | number>} [values] Valorile pentru `{nume}` din text.
 * @returns {string}
 */
export function t(text, values) {
  const translated = DICTIONARIES[language][text] ?? text;
  if (!values) return translated;
  // Înlocuim fiecare `{nume}` cu valoarea lui; un nume fără valoare rămâne cum e, ca să se vadă greșeala.
  return translated.replace(/\{(\w+)\}/g, (match, name) => (name in values ? String(values[name]) : match));
}

/**
 * Limba pentru datele calendaristice din `date-fns` (numele zilelor și lunilor).
 *
 * @returns {import('date-fns').Locale}
 */
export function dateLocale() {
  return language === 'en' ? enUS : ro;
}

/** Codul pentru `Intl` și `localeCompare` (ex. sortarea numelor cu diacritice). */
export function intlLocale() {
  return language === 'en' ? 'en-GB' : 'ro-RO';
}

/** @param {() => void} listener @returns {() => void} */
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Hook: întoarce limba curentă și redesenează componenta când se schimbă.
 * Îl folosesc `App.jsx` (ca să redeseneze paginile) și butonul de limbă.
 *
 * @returns {Language}
 */
export function useLanguage() {
  return useSyncExternalStore(subscribe, getLanguage, getLanguage);
}
