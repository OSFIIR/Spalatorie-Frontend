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
import { FiX } from 'react-icons/fi';
import Modal from '@/components/ui/Modal/Modal';
import './ConfirmDialog.scss';
import { t } from '@/i18n/i18n';

/**
 * Se închide din X, la click în afara ei sau la Escape (dar nu cât timp `busy`).
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string} [props.text] Explicația de sub titlu.
 * @param {import('react').ReactNode} [props.children] Detaliile: un rând (mașina, data, ora) sau o listă.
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
  error,
  confirmLabel,
  danger = false,
  busy = false,
  onConfirm,
  onClose,
}) => {
  // Focusul, tasta Escape și blocarea paginii din spate le face elementul nativ `<dialog>` (vezi `Modal.jsx`).
  return (
    <Modal className="confirm-dialog" label={title} onClose={onClose} dismissable={!busy}>
      <div className="confirm-dialog__box">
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
    </Modal>
  );
};

export default ConfirmDialog;
