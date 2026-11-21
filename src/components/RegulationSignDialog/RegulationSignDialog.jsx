/**
 * @fileoverview Fereastra în care adminul semnează regulamentul, prin DocuSeal.
 *
 * CE E DOCUSEAL?
 * Un serviciu de semnare electronică. Documentul (regulamentul) e pregătit în contul DocuSeal, iar
 * componenta `DocusealForm` din `@docuseal/react` îl afișează direct în pagina noastră (într-un iframe).
 * Userul completează câmpurile cerute și semnează acolo; noi aflăm rezultatul prin evenimente:
 * - `onComplete`: a semnat;
 * - `onDecline`: a refuzat să semneze.
 *
 * Fereastra se închide cu „×”, Escape sau click în afara ei. Componenta-părinte primește la închidere
 * `completed` (true/false), ca să știe dacă păstrează sau scoate bifa de acceptare.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { DocusealForm } from '@docuseal/react';
import { FiCheckCircle, FiX } from 'react-icons/fi';
import './RegulationSignDialog.scss';

/**
 * @param {object} props
 * @param {string} props.src Linkul DocuSeal al documentului.
 * @param {() => void} props.onSigned Chemată imediat ce documentul e semnat.
 * @param {(completed: boolean) => void} props.onClose Chemată la închiderea ferestrei.
 */
export default function RegulationSignDialog({ src, onSigned, onClose }) {
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose(completed);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [completed, onClose]);

  /** Documentul a fost semnat: anunțăm imediat părintele și arătăm confirmarea. */
  const handleComplete = () => {
    setCompleted(true);
    onSigned();
  };

  return createPortal(
    <div className="sign-dialog" onClick={() => onClose(completed)}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Semnează regulamentul"
        className="sign-dialog__box"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sign-dialog__head">
          <h3 className="sign-dialog__title">Semnează regulamentul</h3>
          <button type="button" className="sign-dialog__close" onClick={() => onClose(completed)} aria-label="Închide">
            <FiX size={18} />
          </button>
        </div>

        {completed ? (
          <div className="sign-dialog__done">
            <FiCheckCircle size={40} aria-hidden="true" />
            <p className="sign-dialog__done-title">Regulamentul a fost semnat.</p>
            <p className="sign-dialog__done-text">Poți crea căminul.</p>
            <button type="button" className="auth-page__submit" onClick={() => onClose(true)}>
              Continuă
            </button>
          </div>
        ) : (
          <>
            <p className="sign-dialog__hint">
              Citește regulamentul și semnează-l. Dacă închizi fereastra fără să semnezi, acceptarea se anulează.
            </p>
            <div className="sign-dialog__form">
              <DocusealForm
                src={src}
                language="ro"
                withTitle={false}
                onComplete={handleComplete}
                onDecline={() => onClose(false)}
              />
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
