/**
 * @fileoverview Fereastră care arată codul unui pop-up ca text, fără să-l ruleze.
 *
 * DE CE CA TEXT ȘI NU AFIȘAT
 * Codul pop-up-urilor din listă vine de la server și poate fi scris de un super admin acordat. Dacă l-am pune
 * direct în pagină (`dangerouslySetInnerHTML`, ca în `PopupPreview`), un cod rău-intenționat (de exemplu
 * `<img src=x onerror="...">`) ar rula în panoul tău, cu sesiunea ta de super admin. Ca text, în `<pre>`,
 * React îl afișează literă cu literă și nu se execută nimic.
 *
 * `PopupPreview` rămâne pentru șabloanele din `popups/registry.js`, care sunt cod scris de noi în proiect.
 *
 * Se închide cu ×, cu click pe fundal sau cu Escape. Butonul „Copiază” pune codul în clipboard, ca super
 * adminul să-l poată lipi direct într-o componentă nouă.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';
import '@/components/PopupPreview/PopupPreview.scss';

/**
 * @param {object} props
 * @param {string} props.title Titlul pop-up-ului, afișat sus.
 * @param {string} props.code Codul de arătat.
 * @param {() => void} props.onClose
 * @returns {import('react').ReactPortal}
 */
const CodePreview = ({ title, code, onClose }) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  /** Copiază codul; dacă browserul nu permite, butonul rămâne cum era. */
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return createPortal(
    <div className="popup-overlay" role="presentation" onClick={onClose}>
      <div
        className="popup-card popup-card--code"
        role="dialog"
        aria-modal="true"
        aria-label={`Codul pop-up-ului ${title}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="popup-close" onClick={onClose} aria-label="Închide">
          <FiX size={18} aria-hidden="true" />
        </button>
        <h3 className="sa-code__title">{title}</h3>
        <pre className="sa-code">{code}</pre>
        <div className="sa-actions">
          <button type="button" className="sa-btn sa-btn--ghost sa-btn--small" onClick={copy}>
            {copied ? 'Copiat' : 'Copiază'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default CodePreview;
