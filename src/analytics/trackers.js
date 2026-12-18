/**
 * @fileoverview Pornește și oprește scripturile de statistici, după acordul userului.
 *
 * GOOGLE ANALYTICS 4 (statistici)
 * Încărcăm scriptul `gtag.js` cu ID-ul din `.env` (`VITE_GA_ID`, de forma `G-XXXXXXX`). GA4 numără singur
 * paginile vizitate și în aplicațiile React: observă când se schimbă adresa (navigarea fără reîncărcare),
 * dacă în contul GA e activă opțiunea „Enhanced measurement → Page changes based on browser history”
 * (implicit e activă). Reclamele sunt oprite explicit (`ad_storage: denied`).
 *
 * MICROSOFT CLARITY (hartă de click-uri / heatmap)
 * Gratuit. Arată unde apasă oamenii, cât derulează și înregistrări ale sesiunilor. ID-ul vine din
 * `VITE_CLARITY_ID`. În setările proiectului Clarity alege „Masking: Strict”, ca textele de pe ecran (nume,
 * emailuri, camere) să nu ajungă în înregistrări.
 *
 * RETRAGEREA ACORDULUI
 * Un script deja încărcat nu poate fi „descărcat” din pagină. Așa că la retragere: le spunem scripturilor
 * să se oprească, ștergem cookie-urile lor și reîncărcăm pagina. După reîncărcare nu mai pornesc deloc.
 */
import { CLARITY_ID, GA_ID, GTM_ID } from '@/config/env';

/** Ce am pornit deja în pagina curentă, ca să nu încărcăm același script de două ori. */
const started = { analytics: false, heatmap: false };

/**
 * Adaugă un `<script async>` în `<head>`.
 *
 * @param {string} src
 */
const addScript = (src) => {
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
};

/** Pornește Google Analytics (GA4 `VITE_GA_ID`) și/sau Google Tag Manager (`VITE_GTM_ID`). */
const startAnalytics = () => {
  window.dataLayer = window.dataLayer || [];
  // gtag trebuie să pună în `dataLayer` obiectul `arguments`, nu un array: așa îl așteaptă scriptul Google.
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  if (GTM_ID) {
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    addScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`);
  }
  if (GA_ID) {
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { allow_google_signals: false });
    addScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`);
  }
};

/** Pornește Microsoft Clarity (fragmentul oficial, rescris lizibil). */
const startHeatmap = () => {
  window.clarity =
    window.clarity ||
    function clarity() {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
  addScript(`https://www.clarity.ms/tag/${encodeURIComponent(CLARITY_ID)}`);
};

/**
 * Șterge un cookie pe domeniul curent și pe domeniul părinte (GA și Clarity le pun pe `.osfiir.ro`).
 *
 * @param {string} name
 */
const deleteCookie = (name) => {
  const expired = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  const host = window.location.hostname;
  const parts = host.split('.');
  document.cookie = expired;
  for (let i = 0; i < parts.length - 1; i++) {
    document.cookie = `${expired}; domain=.${parts.slice(i).join('.')}`;
  }
};

/**
 * Șterge cookie-urile serviciilor după prefix.
 *
 * @param {string[]} prefixes Ex. `['_ga']` prinde `_ga` și `_ga_ABC123`.
 */
const deleteCookiesStartingWith = (prefixes) => {
  document.cookie
    .split(';')
    .map((c) => c.split('=')[0].trim())
    .filter((name) => prefixes.some((p) => name.startsWith(p)))
    .forEach(deleteCookie);
};

/**
 * Aduce scripturile la zi cu alegerea userului. Se cheamă la pornire și la fiecare schimbare.
 *
 * @param {{ analytics: boolean, heatmap: boolean } | null} consent `null` = userul n-a ales încă.
 */
export const applyConsent = (consent) => {
  const wantAnalytics = Boolean(consent?.analytics && (GA_ID || GTM_ID));
  const wantHeatmap = Boolean(consent?.heatmap && CLARITY_ID);

  const revoked = (started.analytics && !wantAnalytics) || (started.heatmap && !wantHeatmap);
  if (revoked) {
    if (started.analytics) window.gtag?.('consent', 'update', { analytics_storage: 'denied' });
    if (started.heatmap) window.clarity?.('consent', false);
    deleteCookiesStartingWith(['_ga', '_gid', '_gat', '_clck', '_clsk']);
    window.location.reload();
    return;
  }

  // Acordul poate fi retras și când scripturile n-au apucat să pornească în pagina asta
  // (alegere făcută într-o vizită anterioară): curățăm oricum cookie-urile rămase.
  if (!wantAnalytics) deleteCookiesStartingWith(['_ga', '_gid', '_gat']);
  if (!wantHeatmap) deleteCookiesStartingWith(['_clck', '_clsk']);

  if (wantAnalytics && !started.analytics) {
    started.analytics = true;
    startAnalytics();
  }
  if (wantHeatmap && !started.heatmap) {
    started.heatmap = true;
    startHeatmap();
  }
};
