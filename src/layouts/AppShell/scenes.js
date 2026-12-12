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
  schedule: [
    'translate(-18%, 22%) scale(1.06)',
    'translate(18%, -18%) scale(0.96)',
    'translate(-15%, 18%) scale(1.08)',
  ],
  bookings: [
    'translate(-32%, 38%) scale(1.1)',
    'translate(28%, -32%) scale(1.04)',
    'translate(-22%, -25%) scale(1.12)',
  ],
  admin: ['translate(-24%, 28%) scale(1.08)', 'translate(22%, -24%) scale(1.05)', 'translate(18%, 20%) scale(0.95)'],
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

/**
 * Cheia paginii, pentru animația de intrare și pentru derularea sus la schimbarea paginii.
 * Toate secțiunile profilului au aceeași cheie: trecerea de la „Date personale” la „Parola” e o schimbare
 * în interiorul aceleiași pagini, nu o pagină nouă, deci fără animație și fără salt sus.
 *
 * @param {string} pathname Ex. `/profil/parola`.
 * @returns {string} Ex. `/profil`.
 */
export const viewKey = (pathname) => (pathname.startsWith('/profil') ? '/profil' : pathname);

/**
 * Cât de lată e pagina (clasa `app-shell__container--…` din `App.scss`).
 * - `narrow`: ecranul principal, cu cardurile mașinilor și uscătoarelor (`/`). Rămâne o coloană îngustă
 *   (28rem) pe orice ecran, ca acele carduri să nu se întindă pe tot calculatorul.
 * - `full`: orarul unei mașini (`/masini/...`). Tabelul cu intervale ocupă toată lățimea ecranului, fără
 *   limită, ca să fie cât mai ușor de citit și de apăsat.
 * - `wide`: profilul (meniu în stânga + secțiunea), lat (64rem) de la tabletă în sus.
 * - `normal`: restul (îngust pe telefon, lat de la 1024px).
 *
 * @param {string} pathname
 * @returns {'narrow' | 'wide' | 'full' | 'normal'}
 */
export const containerWidth = (pathname) => {
  if (pathname === '/') return 'narrow';
  if (pathname.startsWith('/masini/')) return 'full';
  if (pathname.startsWith('/profil')) return 'wide';
  return 'normal';
};
