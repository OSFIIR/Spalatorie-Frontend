/**
 * @fileoverview Ține la zi titlul și etichetele din `<head>` când se schimbă pagina sau limba.
 *
 * Nu desenează nimic pe ecran. `index.html` are deja aceste etichete, cu valorile primei pagini; aici doar le
 * schimbăm conținutul, deci nu apar niciodată de două ori. Valorile vin din `config/seo.js`.
 *
 * Schimbarea titlului ajută și cititoarele de ecran: la o navigare fără reîncărcare, titlul e cel care
 * spune pe ce pagină ai ajuns.
 */
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { seoForPath } from '@/config/seo';
import { t, useLanguage } from '@/i18n/i18n';

/**
 * @param {string} selector Eticheta căutată, ex. `meta[name="robots"]`.
 * @param {string} attribute Atributul schimbat (`content` sau `href`).
 * @param {string} value
 */
const setHeadTag = (selector, attribute, value) => {
  document.head.querySelector(selector)?.setAttribute(attribute, value);
};

/**
 * @returns {null}
 */
export default function PageHead() {
  const { pathname } = useLocation();
  const language = useLanguage();

  useEffect(() => {
    const { title, description, index, canonical } = seoForPath(pathname, t);
    document.title = title;
    setHeadTag('meta[name="description"]', 'content', description);
    setHeadTag('meta[name="robots"]', 'content', index ? 'index, follow, max-image-preview:large' : 'noindex');
    setHeadTag('link[rel="canonical"]', 'href', canonical);
    setHeadTag('meta[property="og:title"]', 'content', title);
    setHeadTag('meta[property="og:description"]', 'content', description);
    setHeadTag('meta[property="og:url"]', 'content', canonical);
  }, [pathname, language]);

  return null;
}
