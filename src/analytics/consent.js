/**
 * @fileoverview Alegerea userului despre cookie-urile opționale: o citim, o salvăm și anunțăm schimbările.
 *
 * DE CE AVEM NEVOIE DE ACORD?
 * Legea (GDPR și directiva ePrivacy) cere ca scripturile care urmăresc vizitatorii (Google Analytics,
 * Microsoft Clarity) să pornească DOAR după ce omul a spus „da”. Până atunci nu le încărcăm deloc.
 * Cookie-ul de login nu are nevoie de acord: fără el aplicația nu poate funcționa („strict necesar”).
 *
 * UNDE ȚINEM ALEGEREA?
 * În `localStorage`, sub cheia `cookie-consent`, ca obiect:
 * `{ version: 1, analytics: true, heatmap: false, date: '2026-12-07T10:00:00.000Z' }`.
 * - `analytics` = statistici Google Analytics;
 * - `heatmap` = harta de click-uri Microsoft Clarity;
 * - `version`: dacă adăugăm altă categorie, creștem `CONSENT_VERSION` și toată lumea e întrebată din nou.
 *
 * CUM AFLĂ RESTUL APLICAȚIEI DE SCHIMBĂRI?
 * Prin evenimente ale browserului (`window.dispatchEvent`). Bannerul și încărcătorul de scripturi
 * (`trackers.js`) ascultă evenimentele, deci nu trebuie să se cunoască între ele.
 */
import { CLARITY_ID, GA_ID, GTM_ID } from '@/config/env';

const STORAGE_KEY = 'cookie-consent';
const CONSENT_VERSION = 1;

/** Evenimentul trimis când userul își schimbă alegerea. */
export const CONSENT_CHANGED = 'cookie-consent-changed';

/** Evenimentul care cere bannerului să se deschidă pe „Setări” (din subsol sau din termeni). */
export const OPEN_SETTINGS = 'cookie-settings-open';

/**
 * Ce categorii opționale există în build-ul ăsta. O categorie fără ID în `.env` nu se afișează deloc,
 * pentru că nu avem ce porni.
 */
export const AVAILABLE = {
  analytics: Boolean(GA_ID || GTM_ID),
  heatmap: Boolean(CLARITY_ID),
};

/** `true` dacă măcar un serviciu opțional e configurat, deci are sens să întrebăm userul. */
export const HAS_OPTIONAL_COOKIES = AVAILABLE.analytics || AVAILABLE.heatmap;

/**
 * @typedef {{ version: number, analytics: boolean, heatmap: boolean, date: string }} Consent
 */

/**
 * Alegerea salvată, sau `null` dacă userul n-a ales încă (atunci afișăm bannerul).
 *
 * @returns {Consent | null}
 */
export const readConsent = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
    return saved?.version === CONSENT_VERSION ? saved : null;
  } catch {
    return null;
  }
};

/**
 * Salvează alegerea și anunță aplicația.
 *
 * @param {{ analytics: boolean, heatmap: boolean }} choice
 */
export const saveConsent = ({ analytics, heatmap }) => {
  const consent = {
    version: CONSENT_VERSION,
    analytics: Boolean(analytics && AVAILABLE.analytics),
    heatmap: Boolean(heatmap && AVAILABLE.heatmap),
    date: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
  } catch {
    // Browser fără localStorage (mod privat strict): alegerea ține doar până la închiderea paginii.
  }
  window.dispatchEvent(new CustomEvent(CONSENT_CHANGED, { detail: consent }));
};

/** Deschide bannerul direct pe ecranul de setări. Folosit de linkul „Setări cookie”. */
export const openCookieSettings = () => {
  window.dispatchEvent(new Event(OPEN_SETTINGS));
};
