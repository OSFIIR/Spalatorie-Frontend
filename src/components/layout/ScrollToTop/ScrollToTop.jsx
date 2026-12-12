/**
 * @fileoverview Duce pagina sus de tot, instant, la fiecare schimbare de pagină.
 *
 * DE CE E NEVOIE DE ASTA?
 * Într-o aplicație React, navigarea nu reîncarcă pagina: se schimbă doar componenta afișată. Browserul
 * păstrează deci poziția de derulare de pe pagina veche. Dacă apeși „Termeni și condiții” din subsol, ai
 * ajunge la noua pagină tot jos, lângă subsol. Componenta asta ascultă adresa (`useLocation`) și, când se
 * schimbă pagina (`pathname`), derulează la început.
 *
 * `behavior: 'instant'` sare direct sus, fără animația de derulare.
 * Excepții:
 * - adresele cu `#` (ex. `/termeni#cookie-uri`) vor să ajungă la o anumită secțiune, nu sus; de ele se
 *   ocupă pagina respectivă;
 * - secțiunile profilului (`/profil/parola`...) sunt aceeași pagină (`viewKey`), deci trecerea între ele nu
 *   sare sus: filele rămân unde erau, ca la orice schimbare de filă.
 *
 * Nu afișează nimic (`return null`); e montată o singură dată, în `App.jsx`.
 */
import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { viewKey } from '@/layouts/AppShell/scenes';

/**
 * @returns {null}
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const page = viewKey(pathname);

  // `useLayoutEffect` rulează înainte ca browserul să deseneze noua pagină, deci nu se vede nicio clipă
  // noua pagină derulată jos.
  useLayoutEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [page, hash]);

  return null;
}
