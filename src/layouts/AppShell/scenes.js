/**
 * @fileoverview Pozițiile cercurilor decorative din fundal, câte o „scenă” pentru fiecare pagină,
 * plus funcțiile care aleg scena și tab-ul activ după adresă.
 *
 * Valorile sunt transformări CSS. Procentele sunt relative la mărimea cercului, deci arată la fel pe
 * orice ecran. Cercurile au `transition` în CSS, așa că la schimbarea paginii se mută animat.
 */

/** Pentru fiecare scenă: transformarea cercurilor 1, 2 și 3. */
export const SCENES = {
  machines: ['translate(0%, 0%) scale(1)', 'translate(0%, 0%) scale(1)', 'translate(0%, 0%) scale(1)'],
  schedule: ['translate(-18%, 22%) scale(1.06)', 'translate(18%, -18%) scale(0.96)', 'translate(-15%, 18%) scale(1.08)'],
  bookings: ['translate(-32%, 38%) scale(1.1)', 'translate(28%, -32%) scale(1.04)', 'translate(-22%, -25%) scale(1.12)'],
  admin: ['translate(-24%, 28%) scale(1.08)', 'translate(22%, -24%) scale(1.05)', 'translate(18%, 20%) scale(0.95)'],
  auth: ['translate(-20%, 10%) scale(1.25)', 'translate(10%, -30%) scale(1.15)', 'translate(-30%, 40%) scale(1.3)'],
};

/**
 * @param {string} pathname Adresa curentă (ex. `/masini/M1`).
 * @returns {keyof typeof SCENES}
 */
export const sceneForPath = (pathname) => {
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/rezervari')) return 'bookings';
  if (pathname.startsWith('/masini/')) return 'schedule';
  return 'machines';
};

/**
 * Ce tab e activ în `SegmentedTabs` și în meniu.
 *
 * @param {string} pathname
 * @returns {'admin' | 'profile' | 'bookings' | 'machines'}
 */
export const viewForPath = (pathname) => {
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/profil')) return 'profile';
  if (pathname.startsWith('/rezervari')) return 'bookings';
  return 'machines';
};
