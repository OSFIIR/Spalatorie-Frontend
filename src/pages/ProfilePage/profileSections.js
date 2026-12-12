/**
 * @fileoverview Secțiunile din „Profilul meu”: câte o pagină pentru fiecare, cu adresa ei.
 *
 * Lista e folosită în trei locuri, deci stă aici o singură dată:
 * - meniul din stânga al profilului (tabletă și calculator), în `ProfilePage.jsx`;
 * - filele de deasupra profilului, pe telefon, tot în `ProfilePage.jsx`;
 * - meniul de jos de pe telefon (`MobileDrawer`), sub „Profilul meu”.
 *
 * Emailurile nu au secțiune proprie: comutatorul lor stă în „Date personale”, sub formular. Vechea adresă
 * `/profil/emailuri` nu mai există și duce, ca orice adresă necunoscută, la `/profil`.
 *
 * `path` se adaugă după `/profil`: `''` înseamnă `/profil`, `'parola'` înseamnă `/profil/parola`.
 * O adresă proprie pentru fiecare secțiune înseamnă că butonul „Înapoi” al browserului și un link trimis
 * cuiva duc exact la secțiunea respectivă.
 */
import { FiHome, FiLock, FiShield, FiUser } from 'react-icons/fi';

/**
 * @typedef {object} ProfileSection
 * @property {'personal' | 'password' | 'camin' | 'data'} key
 * @property {string} path Partea de după `/profil/` (goală pentru prima secțiune).
 * @property {string} title Titlul, în română (se traduce cu `t()` la afișare).
 * @property {import('react-icons').IconType} icon
 */

/** @type {ProfileSection[]} */
export const PROFILE_SECTIONS = [
  { key: 'personal', path: '', title: 'Date personale', icon: FiUser },
  { key: 'password', path: 'parola', title: 'Parola', icon: FiLock },
  { key: 'camin', path: 'camin', title: 'Căminul', icon: FiHome },
  { key: 'data', path: 'date', title: 'Datele tale', icon: FiShield },
];

/**
 * @param {ProfileSection} section
 * @returns {string} Adresa completă (ex. `/profil/parola`).
 */
export const profileSectionUrl = (section) => (section.path ? `/profil/${section.path}` : '/profil');

/**
 * Secțiunea deschisă, după adresa din bara browserului.
 *
 * @param {string} pathname Ex. `/profil/parola`.
 * @returns {ProfileSection | null} `null` pentru o adresă necunoscută (ex. `/profil/ceva`).
 */
export const profileSectionForPath = (pathname) => {
  const sub = pathname.replace(/^\/profil\/?/, '').replace(/\/$/, '');
  return PROFILE_SECTIONS.find((section) => section.path === sub) ?? null;
};
