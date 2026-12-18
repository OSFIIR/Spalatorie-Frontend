/**
 * @fileoverview Aplicația pentru userii logați (`AppShell`), descărcată la cerere.
 *
 * Un vizitator vede doar login-ul, deci nu are rost să descarce meniul, lista de mașini și tutorialele.
 * Stă într-un fișier separat fiindcă o folosesc două locuri: `AppRoutes` (o desenează) și `LoginPage` (începe
 * descărcarea cât serverul verifică parola, ca aplicația să apară imediat după login).
 *
 * `wasLoggedIn`: cine a mai intrat în aplicație pe acest dispozitiv e, de obicei, încă logat. Pentru el
 * începem descărcarea din prima clipă, în paralel cu verificarea sesiunii. E doar un indiciu de viteză: dacă
 * greșește, se descarcă un fișier în plus. Cine e logat decide mereu serverul.
 */
import { lazyPage } from './lazyPage';

const STORAGE_KEY = 'was-logged-in';

export const AppShell = lazyPage(() => import('@/layouts/AppShell/AppShell'));

/** Ține minte că pe acest dispozitiv s-a intrat în aplicație. */
export const rememberLogin = () => {
  try {
    localStorage.setItem(STORAGE_KEY, '1');
  } catch {
    // Fără localStorage (mod privat strict) pierdem doar descărcarea în avans.
  }
};

/** @returns {boolean} */
const wasLoggedIn = () => {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

if (wasLoggedIn()) AppShell.preload();
