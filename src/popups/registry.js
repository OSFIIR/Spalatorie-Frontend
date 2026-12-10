/**
 * @fileoverview Lista pop-up-urilor disponibile și transformarea lor în HTML.
 *
 * CUM ADAUGI UN POP-UP NOU
 * 1. Creează `popups/templates/NumePopup.jsx`: o componentă fără props, cu stiluri inline
 *    (`style={{ ... }}`). Stilurile inline sunt singurele care ajung în HTML-ul trimis studenților;
 *    fișierele CSS din acest proiect nu există în aplicația lor.
 * 2. Butoanele care trebuie să închidă pop-up-ul primesc atributul `data-popup-close=""`.
 * 3. Pentru un pop-up lat (fără marginile ferestrei), pune `data-popup-wide=""` pe elementul rădăcină.
 * 4. Adaug-o mai jos în `POPUPS`, cu un `id` unic (rămâne salvat pe server) și un titlu.
 * 5. Fără `<script>`, `onClick` sau formulare: aplicația studenților le șterge oricum (DOMPurify).
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import MultumimPopup from '@/popups/templates/MultumimPopup.jsx';
import FeedbackPopup from '@/popups/templates/FeedbackPopup.jsx';
import CadCraftPopup from '@/popups/templates/CadCraftPopup.jsx';

/** Pop-up-urile din care alege super adminul. `id`-ul nu se schimbă după ce a fost folosit. */
export const POPUPS = [
  { id: 'multumim', title: 'Mulțumim + reguli de bun-simț', Component: MultumimPopup },
  { id: 'feedback', title: 'Cerere de feedback', Component: FeedbackPopup },
  { id: 'cadcraft', title: 'CAD&CRAFT · hackathon OSFIIR', Component: CadCraftPopup },
];

/**
 * @param {string} id
 * @returns {{ id: string, title: string, Component: import('react').ComponentType } | null}
 */
export const getPopup = (id) => POPUPS.find((p) => p.id === id) ?? null;

/**
 * Transformă componenta pop-up-ului în text HTML static (fără React), gata de trimis la server.
 *
 * @param {string} id
 * @returns {string} HTML-ul sau text gol dacă id-ul nu există.
 */
export const renderPopupHtml = (id) => {
  const popup = getPopup(id);
  return popup ? renderToStaticMarkup(createElement(popup.Component)) : '';
};
