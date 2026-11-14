import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import './ConfirmDialog.scss';

/**
 * Fereastră de confirmare (ex: anularea unei rezervări).
 * Se închide la click în afara ei, la Escape sau din butonul de renunțare (nu și cât timp `busy`).
 * `children` = un rând cu detalii (mașina, data, ora).
 */
const ConfirmDialog = ({
  title,
  text,
  children,
  error,
  confirmLabel,
  cancelLabel,
  danger = false,
  busy = false,
  onConfirm,
  onClose,
}) => {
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
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="confirm-dialog__box"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="confirm-dialog__title">{title}</h3>
        {text && <p className="confirm-dialog__text">{text}</p>}
        {children && <p className="confirm-dialog__meta">{children}</p>}

        {error && (
          <p role="alert" className="confirm-dialog__error">
            {error}
          </p>
        )}

        <div className="confirm-dialog__actions">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="confirm-dialog__btn confirm-dialog__btn--ghost"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`confirm-dialog__btn ${
              danger ? 'confirm-dialog__btn--danger' : 'confirm-dialog__btn--primary'
            }`}
          >
            {busy ? 'Se salvează...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ConfirmDialog;
