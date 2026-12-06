/**
 * @fileoverview Alege ce tab e activ (`Mașini` / `Rezervările mele`) după adresa paginii.
 */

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
