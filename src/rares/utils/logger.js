/**
 * @fileoverview Afișarea erorilor în consola browserului.
 *
 * DE CE NU FOLOSIM DIRECT `console.error`?
 * În dezvoltare vrem toată eroarea (stack trace, detalii). În producție, consola oricui o poate citi,
 * așa că afișăm doar tipul și codul, fără date despre utilizator sau răspunsuri ale serverului.
 */
import { IS_DEV } from '@rares/config/env';

/**
 * Scrie o eroare în consolă, cu o etichetă care spune de unde vine.
 *
 * @param {string} context Etichetă scurtă, de forma `zona:acțiune` (ex. `calendar:hold`).
 * @param {unknown} error Eroarea prinsă.
 */
export function logError(context, error) {
  if (IS_DEV) {
    console.error(`[${context}]`, error);
    return;
  }
  console.error(`[${context}]`, error?.name ?? 'Error', error?.status ?? error?.code ?? '');
}
