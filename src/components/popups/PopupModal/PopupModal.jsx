/**
 * @fileoverview Fereastra care afișează pop-up-ul trimis de super admin (după o rezervare).
 *
 * DE CE DOMPurify?
 * Pop-up-ul vine ca text HTML de la server. Dacă l-am pune direct în pagină și cineva ar reuși să
 * strecoare un `<script>` sau un `onclick="..."`, codul lui ar rula în contul studentului (atac XSS).
 * `DOMPurify.sanitize` scoate tot ce poate rula cod și păstrează doar HTML-ul de afișare.
 * Permitem în plus `target` (linkuri în tab nou) și `data-popup-close` (butoanele care închid).
 *
 * DE CE `dangerouslySetInnerHTML`?
 * React nu lasă, din motive de siguranță, să pui HTML ca text. Numele „dangerously” te avertizează
 * să faci asta doar cu HTML curățat, cum facem aici. `useMemo` curăță o singură dată pentru același HTML.
 *
 * Butoanele din pop-up cu atributul `data-popup-close` închid fereastra: ascultăm click-urile pe
 * conținut și verificăm cu `closest` dacă s-a apăsat pe un astfel de element.
 */
import { useEffect, useMemo, useRef } from 'react';
import { FiX } from 'react-icons/fi';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import DOMPurify from 'dompurify';
import './PopupModal.scss';
import { t } from '@/i18n/i18n';

// Forțăm rel="noopener noreferrer" pe orice link cu target din pop-up-urile HTML
// și permitem doar protocoale sigure.
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A' && node.hasAttribute('target')) {
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

/**
 * @param {object} props
 * @param {string} props.html HTML-ul pop-up-ului (va fi curățat).
 * @param {string} [props.title] Titlul, pentru cititoarele de ecran.
 * @param {() => void} props.onClose
 */
const PopupModal = ({ html, title, onClose }) => {
  const clean = useMemo(
    () =>
      DOMPurify.sanitize(html ?? '', {
        ADD_ATTR: ['target', 'data-popup-close'],
        ALLOW_UNKNOWN_PROTOCOLS: false,
      }),
    [html],
  );

  // Focusul tastaturii intră în fereastră și revine la închidere (vezi `hooks/useDialogFocus.js`).
  const panelRef = useRef(null);
  useDialogFocus(panelRef);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const onContentClick = (e) => {
    if (e.target.closest('[data-popup-close]')) onClose();
  };

  if (!clean) return null;

  return createPortal(
    <div className="popup-modal" role="presentation" onClick={onClose}>
      <div
        className={`popup-modal__card ${clean.includes('data-popup-wide') ? 'popup-modal__card--wide' : ''}`}
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title || t('Anunț')}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="popup-modal__close" onClick={onClose} aria-label={t('Închide')}>
          <FiX size={18} aria-hidden="true" />
        </button>
        <div onClick={onContentClick} dangerouslySetInnerHTML={{ __html: clean }} />
      </div>
    </div>,
    document.body,
  );
};

export default PopupModal;
