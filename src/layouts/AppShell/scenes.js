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
  schedule: ['translate(-35%, 40%) scale(1.1)', 'translate(25%, -25%) scale(0.95)', 'translate(45%, 25%) scale(1.1)'],
  bookings: ['translate(-90%, 80%) scale(1.2)', 'translate(70%, -60%) scale(0.9)', 'translate(90%, -30%) scale(1.25)'],
  admin: ['translate(-60%, 120%) scale(1.3)', 'translate(40%, -90%) scale(1.1)', 'translate(60%, 40%) scale(0.9)'],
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
