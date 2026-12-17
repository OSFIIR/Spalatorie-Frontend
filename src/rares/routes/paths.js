/**
 * @fileoverview Adresele aplicației și verificarea adreselor de întoarcere după login.
 *
 * Folosite de paznicii din `routes/guards.jsx`, de `AppRoutes` și de `LoginPage`.
 */
import { matchPath } from 'react-router-dom';

/**
 * Adresele din aplicație care cer login. Un vizitator pe una dintre ele merge pe login; pe orice altă
 * adresă necunoscută vede pagina „404”.
 */
export const PRIVATE_PATHS = ['/', '/masini', '/masini/:machineId', '/rezervari', '/profil', '/profil/*', '/admin', '/admin/*'];

/**
 * @param {string} pathname
 * @returns {boolean} Adresa e una dintre paginile pentru useri logați?
 */
export const isPrivatePath = (pathname) => PRIVATE_PATHS.some((pattern) => matchPath(pattern, pathname));

/**
 * Întoarce adresa doar dacă e o pagină din aplicația noastră; altfel pagina principală.
 *
 * @param {unknown} path Ex. `/rezervari` (bun), `https://alt-site.ro` sau `//alt-site.ro` (respinse).
 * @returns {string}
 */
export const safeRedirect = (path) => {
  if (typeof path !== 'string') return '/';
  if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) return '/';
  if (/^\/(login|inregistrare|camin-nou|password)/.test(path)) return '/';
  return path;
};
