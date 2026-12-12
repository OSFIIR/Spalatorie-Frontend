import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';
import '../PopupPreview/PopupPreview.scss';

const buildPreviewDocument = (html) => `<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; media-src data:; object-src 'none'; base-uri 'none'; form-action 'none'">
  </head>
  <body style="margin:0">${html}</body>
</html>`;

/**
 * Preview izolat pentru HTML venit din backend; codul din iframe nu poate rula scripturi
 * sau accesa panoul de administrare.
 *
 * @param {{ html: string, title: string, onClose: () => void }} props
 */
const PopupHtmlPreview = ({ html, title, onClose }) => {
  const documentHtml = useMemo(() => buildPreviewDocument(html), [html]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const wide = html.includes('data-popup-wide');

  return createPortal(
    <div className="popup-overlay" role="presentation" onClick={onClose}>
      <div
        className={`popup-card ${wide ? 'popup-card--wide' : ''} popup-card--html-preview`}
        role="dialog"
        aria-modal="true"
        aria-label={`Previzualizare: ${title}`}
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="popup-close" onClick={onClose} aria-label="Închide">
          <FiX size={18} aria-hidden="true" />
        </button>
        <iframe className="popup-preview-frame" title={`Previzualizare: ${title}`} sandbox="" srcDoc={documentHtml} />
      </div>
    </div>,
    document.body,
  );
};

export default PopupHtmlPreview;
