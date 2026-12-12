/**
 * @fileoverview Fereastra de confirmare pentru ștergerea unui cămin.
 *
 * DE CE TREBUIE TASTAT NUMELE?
 * Ștergerea nu se poate anula. Un simplu „Da / Nu” se apasă ușor din reflex, mai ales că toate cardurile
 * arată la fel. Cerând numele căminului (ex. `P4`), butonul roșu se activează doar când super adminul a
 * citit și a confirmat exact căminul pe care îl șterge.
 *
 * CE SE ÎNTÂMPLĂ LA ȘTERGERE (o spunem și în fereastră)
 * - se șterg căminul, camerele, documentele, programările și mentenanțele lui;
 * - studenții și adminii căminului NU sunt șterși: sunt delogați, iar la următorul login aplicația
 *   îi trimite în profil, să-și aleagă alt cămin.
 *
 * FEREASTRA
 * Folosește aceleași clase ca previzualizările de pop-up (`popup-overlay`, `popup-card`).
 * `createPortal` o pune direct în `<body>`, peste toată pagina. `Esc` sau click în afara ei o închid,
 * dar nu cât timp ștergerea e în curs (`busy`), ca să nu pară anulată.
 */
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiTrash2, FiX } from 'react-icons/fi';

/**
 * @param {object} props
 * @param {string} props.name Căminul de șters.
 * @param {boolean} props.busy Ștergerea e în curs.
 * @param {string | null} props.error Mesajul de eroare de la server, dacă ștergerea a eșuat.
 * @param {() => void} props.onConfirm Chemată când super adminul confirmă.
 * @param {() => void} props.onClose Chemată la X, `Esc` sau click în afara ferestrei.
 * @returns {import('react').ReactPortal}
 */
export default function DeleteCaminDialog({ name, busy, error, onConfirm, onClose }) {
  const [typed, setTyped] = useState('');
  const inputRef = useRef(null);
  const matches = typed.trim().toUpperCase() === name.toUpperCase();

  // La deschidere punem cursorul direct în câmp, ca super adminul să poată scrie imediat.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  /** @param {import('react').FormEvent} e */
  const submit = (e) => {
    e.preventDefault();
    if (matches && !busy) onConfirm();
  };

  return createPortal(
    <div className="popup-overlay" role="presentation" onClick={busy ? undefined : onClose}>
      <form
        className="popup-card sa-delete-camin"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-camin-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <button type="button" className="popup-close" onClick={onClose} disabled={busy} aria-label="Închide">
          <FiX size={18} aria-hidden="true" />
        </button>
        <h3 id="delete-camin-title" className="sa-delete-camin__title">
          Ștergi căminul {name}?
        </h3>
        <ul className="sa-delete-camin__list">
          <li>Se șterg definitiv camerele, documentele, programările și mentenanțele căminului.</li>
          <li>
            Studenții și adminii rămân cu contul, dar sunt delogați. La următorul login își aleg alt cămin din profil.
          </li>
          <li>Ștergerea nu se poate anula. Dacă vrei doar să oprești spălătoria, dezactiveaz-o.</li>
        </ul>

        <label className="sa-field">
          <span className="sa-field__label">
            Scrie <strong>{name}</strong> ca să confirmi
          </span>
          <input
            ref={inputRef}
            className="sa-input"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={busy}
            autoComplete="off"
            spellCheck={false}
          />
        </label>

        {error && (
          <p className="sa-error" role="alert">
            {error}
          </p>
        )}

        <div className="sa-delete-camin__actions">
          <button type="submit" className="sa-btn sa-btn--danger-solid" disabled={!matches || busy}>
            <FiTrash2 size={16} aria-hidden="true" /> {busy ? 'Se șterge...' : `Șterge ${name}`}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
