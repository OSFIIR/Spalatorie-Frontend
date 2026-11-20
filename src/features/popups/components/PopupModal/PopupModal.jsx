import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import DOMPurify from 'dompurify';
import './PopupModal.scss';

const PopupModal = ({ html, title, onClose }) => {
  const clean = useMemo(
    () => DOMPurify.sanitize(html ?? '', { ADD_ATTR: ['target', 'data-popup-close'] }),
    [html]
  );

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
        role="dialog"
        aria-modal="true"
        aria-label={title || 'Anunț'}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="popup-modal__close" onClick={onClose} aria-label="Închide">
          ×
        </button>
        <div onClick={onContentClick} dangerouslySetInnerHTML={{ __html: clean }} />
      </div>
    </div>,
    document.body
  );
};

export default PopupModal;
