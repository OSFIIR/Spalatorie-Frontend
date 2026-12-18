/**
 * @fileoverview Titlul, descrierea și regula de indexare pentru fiecare adresă a aplicației.
 *
 * DE CE E NEVOIE?
 * Aplicația are un singur `index.html`, deci fără asta toate paginile ar avea același titlu în tab, în
 * istoricul browserului și în Google. Componenta `PageHead` citește tabelul de aici la fiecare schimbare de pagină.
 *
 * CE SE INDEXEAZĂ?
 * Doar paginile pe care le poate vedea oricine (`index: true`). Restul cer login: Google ar vedea oricum
 * formularul de login, deci le marcăm `noindex`.
 *
 * ADRESA CANONICĂ
 * Dacă aceeași pagină se deschide la două adrese, `canonical` îi spune lui Google care e cea principală.
 * `/login` arată același formular ca `/` pentru un vizitator, deci trimite la `/`.
 *
 * Titlurile și descrierile lui `/` sunt scrise și în `index.html` (le citesc WhatsApp și Facebook, care nu
 * rulează JavaScript). Dacă le schimbi aici, schimbă-le și acolo, plus `public/llms.txt`.
 * O pagină publică nouă se adaugă și în `public/sitemap.xml`.
 */
import { matchPath } from 'react-router-dom';

/** Adresa site-ului publicat. Nu depinde de locul unde rulează acum aplicația (localhost sau server). */
export const SITE_URL = 'https://spalatorie.osfiir.ro';

const SITE_NAME = 'Spălătorie OSFIIR';

const HOME_DESCRIPTION =
  'Programezi online mașina de spălat sau uscătorul din căminul studențesc și vezi live ce intervale sunt libere. Aplicație făcută de OSFIIR pentru studenți.';

/**
 * @typedef {object} PageSeo
 * @property {string} path Tiparul adresei, ca la rute (`/masini/:machineId`).
 * @property {string} title
 * @property {string} [description]
 * @property {boolean} [index] Apare în motoarele de căutare.
 * @property {string} [canonical] Adresa principală, dacă diferă de cea curentă.
 * @property {boolean} [full] Titlul e deja complet: nu îi mai adăugăm numele site-ului.
 */

/** @type {PageSeo[]} Se folosește prima potrivire, de sus în jos. */
const PAGES = [
  {
    path: '/',
    title: 'Spălătorie cămin: programări online la mașini de spălat | OSFIIR',
    description: HOME_DESCRIPTION,
    index: true,
    full: true,
  },
  {
    path: '/login',
    title: 'Intră în cont',
    description: HOME_DESCRIPTION,
    index: true,
    canonical: '/',
  },
  {
    path: '/inregistrare',
    title: 'Creează cont de student',
    description:
      'Îți faci cont cu căminul și camera ta, apoi programezi mașina de spălat sau uscătorul direct din telefon.',
    index: true,
  },
  {
    path: '/camin-nou',
    title: 'Înregistrează spălătoria căminului',
    description:
      'Administrezi un cămin studențesc? Adaugi mașinile de spălat, uscătoarele și programul, iar studenții își fac singuri programările online.',
    index: true,
  },
  {
    path: '/termeni',
    title: 'Termeni și condiții',
    description:
      'Regulile platformei Spălătorie OSFIIR: contul, programările la mașinile de spălat și uscătoare, datele personale și cookie-urile.',
    index: true,
  },
  { path: '/password/forgot', title: 'Parolă uitată' },
  { path: '/password/reset', title: 'Parolă nouă' },
  { path: '/masini/:machineId', title: 'Orar și rezervare' },
  { path: '/rezervari', title: 'Rezervările mele' },
  { path: '/profil/*', title: 'Profilul meu' },
  { path: '/admin/*', title: 'Panou administrator' },
];

/** Pentru o adresă care nu există în tabel. */
const NOT_FOUND = { title: 'Pagina nu există' };

/**
 * @param {string} pathname Adresa curentă, ex. `/masini/M1`.
 * @param {(text: string) => string} t Funcția de traducere.
 * @returns {{ title: string, description: string, index: boolean, canonical: string }}
 */
export const seoForPath = (pathname, t) => {
  const page = PAGES.find(({ path }) => matchPath(path, pathname)) ?? NOT_FOUND;
  return {
    title: page.full ? t(page.title) : `${t(page.title)} | ${SITE_NAME}`,
    description: t(page.description ?? HOME_DESCRIPTION),
    index: Boolean(page.index),
    canonical: SITE_URL + (page.canonical ?? pathname),
  };
};
