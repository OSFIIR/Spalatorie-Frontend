/**
 * @fileoverview Jurnalul cu cererile către server care au căzut: server oprit, endpoint care nu
 * există (404), eroare internă (5xx) sau conexiunea live (WebSocket) care dă eroare.
 *
 * DE CE EXISTĂ
 * Multe pagini cer date în fundal și, dacă cererea cade, nu au unde să arate eroarea: pagina rămâne
 * goală, iar eroarea apare doar în consola browserului. Super adminul nu are de unde ști că o
 * funcție din backend lipsește sau a picat. Aici strângem toate aceste căderi într-un singur loc,
 * iar componenta `ApiFailuresPanel` le afișează sus, pe orice pagină.
 *
 * CE NU INTRĂ AICI
 * Răspunsurile „normale” de la server, cum ar fi „Nu ai permisiunea” sau „Date invalide”: alea nu
 * înseamnă că API-ul a picat, ci că cererea a fost refuzată, și fiecare pagină le arată singură.
 * Nici 401 (nu ești logat): de asta se ocupă sesiunea.
 *
 * CUM FUNCȚIONEAZĂ
 * E un mic „store” fără React: o listă ținută în memorie plus o mulțime de ascultători. Cine
 * raportează o cădere cheamă `reportFailure`; componenta React se abonează cu `subscribeFailures`
 * și citește lista cu `getFailures` (prin `useSyncExternalStore`, vezi `ApiFailuresPanel`).
 * Aceeași cădere repetată (același endpoint, același cod) nu adaugă un rând nou: crește doar
 * contorul și ora ultimei apariții, ca un endpoint cerut la fiecare 30 de secunde să nu umple ecranul.
 */

/**
 * @typedef {object} ApiFailure
 * @property {string} key Cheia unică: metodă + adresă + cod. Două căderi cu aceeași cheie se unesc.
 * @property {string} method Metoda HTTP (`GET`, `POST`...) sau `LIVE` pentru WebSocket.
 * @property {string} path Adresa cerută, de exemplu `/monitor/camine`.
 * @property {number} status Codul HTTP (0 = serverul nu a răspuns deloc).
 * @property {string} message Explicația pe înțeles.
 * @property {number} count De câte ori a căzut.
 * @property {number} lastAt Când a căzut ultima oară (milisecunde, ca `Date.now()`).
 */

/** Câte căderi diferite ținem minte. Cele mai vechi ies din listă. */
const MAX_FAILURES = 20;

/** @type {ApiFailure[]} Lista curentă. O înlocuim mereu cu una nouă, ca React să vadă schimbarea. */
let failures = [];

/** @type {Set<() => void>} Funcțiile chemate la fiecare schimbare a listei. */
const listeners = new Set();

/** Anunță toți ascultătorii că lista s-a schimbat. */
const emit = () => listeners.forEach((listener) => listener());

/**
 * Spune dacă un cod HTTP înseamnă că API-ul a picat sau nu există.
 * 0 = serverul nu a răspuns, 404/405 = endpoint inexistent, 5xx = eroare în server.
 *
 * @param {number} status
 * @returns {boolean}
 */
export const isApiDown = (status) => status === 0 || status === 404 || status === 405 || status >= 500;

/**
 * Notează o cădere. Dacă aceeași cădere există deja, îi crește contorul și o mută în capul listei.
 *
 * @param {{ method?: string, path?: string, status: number, message: string }} failure
 */
export function reportFailure({ method = 'GET', path = '', status, message }) {
  const key = `${method} ${path} ${status}`;
  const existing = failures.find((item) => item.key === key);
  const next = existing
    ? { ...existing, message, count: existing.count + 1, lastAt: Date.now() }
    : { key, method, path, status, message, count: 1, lastAt: Date.now() };
  failures = [next, ...failures.filter((item) => item.key !== key)].slice(0, MAX_FAILURES);
  emit();
}

/**
 * Scoate o cădere din listă (butonul „x” de pe rând).
 *
 * @param {string} key
 */
export function dismissFailure(key) {
  failures = failures.filter((item) => item.key !== key);
  emit();
}

/** Golește lista (butonul „Ascunde tot”). */
export function clearFailures() {
  failures = [];
  emit();
}

/** @returns {ApiFailure[]} Lista curentă. Aceeași referință cât timp nu s-a schimbat nimic. */
export const getFailures = () => failures;

/**
 * Abonează o funcție la schimbări.
 *
 * @param {() => void} listener
 * @returns {() => void} Funcția care anulează abonarea.
 */
export function subscribeFailures(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
