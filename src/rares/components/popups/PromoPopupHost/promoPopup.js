/**
 * @fileoverview Verificarea pop-up-ului de la super admin după o rezervare (vezi `PromoPopupHost.jsx`).
 *
 * Funcția trimite un eveniment al browserului; `PromoPopupHost`, montat în `AppShell`, îl ascultă și
 * deschide fereastra. Așa, cine face rezervarea nu trebuie să țină el pop-up-ul pe ecran.
 */
import { popupApi } from '@rares/api/popupApi';

/** Numele evenimentului care cere afișarea unui pop-up. */
export const SHOW_EVENT = 'promo-popup-show';

/**
 * Întreabă serverul dacă e momentul unui pop-up și, dacă da, îl afișează. De chemat după FIECARE
 * rezervare reușită. Nu aruncă erori: un pop-up ratat nu trebuie să strice rezervarea.
 *
 * @returns {Promise<void>}
 */
export async function checkPromoPopup() {
  const popup = await popupApi.next();
  if (popup) window.dispatchEvent(new CustomEvent(SHOW_EVENT, { detail: popup }));
}
