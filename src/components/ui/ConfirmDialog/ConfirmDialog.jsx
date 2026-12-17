/**
 * @fileoverview Fereastră de confirmare refolosibilă („Anulezi rezervarea?” → Da / Nu).
 *
 * CE E UN PORTAL?
 * `createPortal(element, document.body)` desenează fereastra direct în `<body>`, nu în interiorul
 * componentei care o folosește. Altfel, un părinte cu `overflow: hidden` sau `transform` ar putea
 * tăia sau poziționa greșit fereastra. Pentru React, ea rămâne totuși copilul componentei
 * (primește props, evenimentele urcă normal).
 *
 * `e.stopPropagation()` pe cutie: un click în interiorul ferestrei să nu ajungă la fundal,
 * care o închide.
 */
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import './ConfirmDialog.scss';
import { t } from '@/i18n/i18n';

/**
 * Se închide din X, la click în afara ei sau la Escape (dar nu cât timp `busy`).
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string} [props.text] Explicația de sub titlu.
 * @param {import('react').ReactNode} [props.children] Detaliile: un rând (mașina, data, ora) sau o listă.
 * @param {{ label: string, value: import('react').ReactNode }[]} [props.details] Detalii afișate ca o fișă
 *   (etichetă + valoare pe câte un rând), ex. numele, emailul și camera utilizatorului șters.
 * @param {string} [props.error] Mesaj de eroare afișat deasupra butoanelor.
 * @param {string} props.confirmLabel
 * @param {boolean} [props.danger] Butonul de confirmare roșu (acțiuni distructive).
 * @param {boolean} [props.busy] Blochează butoanele cât timp se salvează.
 * @param {() => void} props.onConfirm
 * @param {() => void} props.onClose
 */
const ConfirmDialog = ({
  title,
  text,
  children,
  details,
  error,
  confirmLabel,
  danger = false,
  busy = false,
  onConfirm,
  onClose,
}) => {
  // Focusul tastaturii intră în fereastră și revine la închidere (vezi `hooks/useDialogFocus.js`).
  const panelRef = useRef(null);
  useDialogFocus(panelRef);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [busy, onClose]);

  return createPortal(
    <div className="confirm-dialog" onClick={() => !busy && onClose()}>
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="confirm-dialog__box"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="confirm-dialog__head">
          <h3 className="confirm-dialog__title">{title}</h3>
          <button
            type="button"
            className="confirm-dialog__close"
            onClick={onClose}
            disabled={busy}
            aria-label={t('Închide')}
          >
            <FiX size={18} aria-hidden="true" />
          </button>
        </div>
        {text && <p className="confirm-dialog__text">{text}</p>}
        {/* `<div>`, nu `<p>`: detaliile pot fi și o listă (ex. programările anulate de o mentenanță),
            iar HTML nu permite o listă în interiorul unui paragraf */}
        {details?.length > 0 && (
          <dl className="confirm-dialog__details">
            {details
              .filter((d) => d.value !== null && d.value !== undefined && d.value !== '')
              .map((d) => (
                <div key={d.label} className="confirm-dialog__detail">
                  <dt>{d.label}</dt>
                  <dd>{d.value}</dd>
                </div>
              ))}
          </dl>
        )}
        {children && <div className="confirm-dialog__meta">{children}</div>}

        {error && (
          <p role="alert" className="confirm-dialog__error">
            {error}
          </p>
        )}

        <div className="confirm-dialog__actions">
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`confirm-dialog__btn ${danger ? 'confirm-dialog__btn--danger' : 'confirm-dialog__btn--primary'}`}
          >
            {busy ? t('Se salvează...') : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default ConfirmDialog;
