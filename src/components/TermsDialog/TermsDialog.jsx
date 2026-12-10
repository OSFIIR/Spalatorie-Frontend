/**
 * @fileoverview Fereastra pop-up cu termenii și condițiile, deschisă când bifezi „Accept termenii”.
 *
 * FLUXUL
 * 1. Userul bifează căsuța din formular (înregistrare sau creare cămin).
 * 2. În loc să se bifeze direct, se deschide fereastra asta, cu tot textul.
 * 3. „Accept” → bifa rămâne. „Închide”, ×, Escape sau click pe fundal → bifa nu se pune.
 *
 * `createPortal` desenează fereastra direct în `<body>`, peste tot restul paginii, chiar dacă în cod
 * componenta stă în interiorul formularului.
 */
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { FiX } from 'react-icons/fi';
import TermsContent from '@/components/TermsContent/TermsContent';
import './TermsDialog.scss';
import { t } from '@/i18n/i18n';

/**
 * @param {object} props
 * @param {() => void} props.onAccept Chemată la „Accept”.
 * @param {() => void} props.onClose Chemată când fereastra se închide fără acceptare.
 * @returns {import('react').ReactPortal}
 */
export default function TermsDialog({ onAccept, onClose }) {
  // Focusul tastaturii intră în fereastră și revine la închidere (vezi `hooks/useDialogFocus.js`).
  const panelRef = useRef(null);
  useDialogFocus(panelRef);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div className="terms-dialog" onClick={onClose}>
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-dialog-title"
        className="terms-dialog__box"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="terms-dialog__head">
          <h2 id="terms-dialog-title" className="terms-dialog__title">{t('Termeni și condiții')}</h2>
          <button type="button" className="terms-dialog__close" onClick={onClose} aria-label={t('Închide')}>
            <FiX size={18} />
          </button>
        </div>

        <div className="terms-dialog__body">
          <TermsContent compact />
        </div>

        <div className="terms-dialog__actions">
          <button type="button" className="auth-page__secondary" onClick={onClose}>
            {t('Închide')}
          </button>
          <button type="button" className="auth-page__submit terms-dialog__accept" onClick={onAccept}>
            {t('Accept termenii')}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
