/**
 * @fileoverview Previzualizarea unui pop-up, exact cum îl va vedea studentul.
 *
 * Afișăm HTML-ul generat din componenta pop-up-ului. Aici `dangerouslySetInnerHTML` e sigur: HTML-ul
 * vine din propriile noastre componente (`popups/templates`), nu de la un utilizator.
 * Butoanele cu `data-popup-close` închid fereastra, ca în aplicația principală; link-urile nu sunt
 * urmate în previzualizare (`preventDefault`). Pop-up-urile care au `data-popup-wide` primesc fereastra lată.
 */
import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import DOMPurify from 'dompurify';
import { FiX } from 'react-icons/fi';
import './PopupPreview.scss';

/**
 * @param {{ html: string, onClose: () => void }} props
 */
const PopupPreview = ({ html, onClose }) => {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const safeHtml = useMemo(
    () => DOMPurify.sanitize(html ?? '', { ADD_ATTR: ['target', 'data-popup-close', 'data-popup-wide'] }),
    [html],
  );

  const onContentClick = (e) => {
    if (e.target.closest('[data-popup-close]')) {
      if (e.target.closest('a')) e.preventDefault();
      onClose();
    }
  };

  return createPortal(
    <div className="popup-overlay" role="presentation" onClick={onClose}>
      <div
        className={`popup-card ${html.includes('data-popup-wide') ? 'popup-card--wide' : ''}`}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="popup-close" onClick={onClose} aria-label="Închide">
          <FiX size={18} aria-hidden="true" />
        </button>
        <div onClick={onContentClick} dangerouslySetInnerHTML={{ __html: safeHtml }} />
      </div>
    </div>,
    document.body,
  );
};

export default PopupPreview;
