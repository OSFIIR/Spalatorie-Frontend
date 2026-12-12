/**
 * @fileoverview Focusul tastaturii pentru ferestrele pop-up (dialoguri), ca să poată fi folosite fără mouse.
 *
 * PROBLEMA
 * Când se deschide o fereastră peste pagină, focusul (elementul care primește tastele) rămâne pe butonul din
 * spatele ei. Cine folosește tastatura sau un cititor de ecran nu „intră” în fereastră, iar cu Tab ajunge pe
 * elemente ascunse sub fundalul închis.
 *
 * CE FACE HOOK-UL
 * 1. La deschidere mută focusul în fereastră: pe elementul marcat cu `data-autofocus`, altfel pe primul
 *    câmp sau buton, altfel pe fereastra însăși.
 * 2. Ține Tab și Shift+Tab în interiorul ferestrei („focus trap”): după ultimul buton revine la primul.
 * 3. La închidere întoarce focusul pe elementul apăsat înainte (de ex. butonul „Șterge”), ca userul să nu
 *    se piardă în pagină.
 * 4. Blochează derularea paginii din spate cât e deschisă fereastra. Dacă sunt mai multe ferestre deschise
 *    una peste alta (ex. fereastra unui student și „Mută utilizatorul” peste ea), le numără (`openDialogs`):
 *    derularea revine abia când se închide ultima, indiferent în ce ordine se închid.
 *
 * Escape-ul îl tratează fiecare dialog singur (unele nu se închid cât timp salvează).
 *
 * FOLOSIRE
 * `const panelRef = useRef(null); useDialogFocus(panelRef);` și `<div ref={panelRef} role="dialog" tabIndex={-1}>`.
 */
import { useEffect } from 'react';

/** Câte ferestre sunt deschise acum și ce `overflow` avea `<body>` înainte de prima. */
let openDialogs = 0;
let overflowBefore = '';

/** Prima fereastră deschisă oprește derularea paginii; următoarele doar se numără. */
const lockScroll = () => {
  if (openDialogs === 0) {
    overflowBefore = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  openDialogs += 1;
};

/** Ultima fereastră închisă repune derularea cum era înainte de prima. */
const unlockScroll = () => {
  openDialogs = Math.max(0, openDialogs - 1);
  if (openDialogs === 0) document.body.style.overflow = overflowBefore;
};

/** Elementele în care se poate ajunge cu Tab. */
const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * @param {HTMLElement} root
 * @returns {HTMLElement[]} Elementele focusabile și vizibile din `root`, în ordinea din pagină.
 */
const focusableIn = (root) =>
  [...root.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement);

/**
 * @param {import('react').RefObject<HTMLElement | null>} panelRef Elementul cu `role="dialog"`.
 * @param {boolean} [active] `false` = dezactivat (de ex. fereastra e ascunsă, dar componenta rămâne montată).
 */
export function useDialogFocus(panelRef, active = true) {
  useEffect(() => {
    const panel = panelRef.current;
    if (!active || !panel) return undefined;

    const previous = document.activeElement;
    const target = panel.querySelector('[data-autofocus]') || focusableIn(panel)[0] || panel;
    target.focus({ preventScroll: true });

    const onKeyDown = (e) => {
      if (e.key !== 'Tab') return;
      const items = focusableIn(panel);
      if (items.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    };

    lockScroll();
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      unlockScroll();
      if (previous instanceof HTMLElement && document.contains(previous)) previous.focus({ preventScroll: true });
    };
  }, [panelRef, active]);
}
