/**
 * @fileoverview Ce trebuie să știe `AppShell` despre adresa curentă: tab-ul activ și cheia paginii.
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

/**
 * Cheia paginii, pentru animația de intrare și pentru derularea sus la schimbarea paginii.
 * Toate secțiunile profilului au aceeași cheie: trecerea de la „Date personale” la „Parola” e o schimbare
 * în interiorul aceleiași pagini, nu o pagină nouă, deci fără animație și fără salt sus.
 *
 * @param {string} pathname Ex. `/profil/parola`.
 * @returns {string} Ex. `/profil`.
 */
export const viewKey = (pathname) => (pathname.startsWith('/profil') ? '/profil' : pathname);
