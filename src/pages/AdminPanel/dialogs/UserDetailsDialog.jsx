/**
 * @fileoverview Fereastra cu un student, deschisă din „Harta camerelor”. Conține exact cardul din pagina
 * „Utilizatori” (`admin.renderUserCard`), deci are aceleași date și aceleași butoane: activare, rol, mutare,
 * ștergere. Nu am refăcut cardul: orice schimbare la el apare și aici.
 *
 * CUM RĂMÂNE LA ZI
 * Fereastra primește userul din lista panoului la fiecare randare. Dacă adminul îl activează sau îl face
 * admin, cardul se schimbă pe loc. Dacă îl mută în alt cămin sau îl șterge, userul dispare din listă, iar
 * `RoomsMapCard` închide fereastra singur.
 *
 * Ferestrele „Mută utilizatorul” și „Șterge” se deschid peste aceasta (sunt adăugate mai târziu în pagină,
 * deci stau deasupra). Cât timp una dintre ele e deschisă, Escape o închide doar pe ea, nu și fereastra asta.
 */
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { t } from '@/i18n/i18n';
import './UserDetailsDialog.scss';

/**
 * Aceleași culori și etichete ca în coloanele din „Utilizatori”.
 *
 * @param {{ role?: string, approved?: boolean }} user
 * @returns {[string, string, string]} Clasa cardului, clasa etichetei și textul etichetei.
 */
const cardLook = (user) => {
  if (user.role === 'admin') return ['adm__kcard--mint', 'adm__kcard-tag--mint', t('Administrator')];
  if (user.approved === false) return ['adm__kcard--purple', 'adm__kcard-tag--amber', t('Așteaptă activarea')];
  return ['adm__kcard--cyan', 'adm__kcard-tag--cyan', t('Locatar aprobat')];
};

/**
 * @param {object} props
 * @param {object} props.user Studentul afișat (din `admin.users`).
 * @param {object} props.admin Starea panoului (vezi `AdminPanel.jsx`).
 * @param {() => void} props.onClose Închide fereastra.
 * @returns {import('react').ReactPortal}
 */
export default function UserDetailsDialog({ user, admin, onClose }) {
  const { movingUser, deletingUser, renderUserCard } = admin;
  const panelRef = useRef(null);
  useDialogFocus(panelRef);

  /** O altă fereastră (mutare / ștergere) e deschisă peste aceasta. */
  const covered = Boolean(movingUser || deletingUser);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !covered) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [covered, onClose]);

  const [accentClass, tagClass, tagLabel] = cardLook(user);

  // `createPortal` pune fereastra direct în `<body>`, ca să acopere tot ecranul, nu doar cardul hărții.
  return createPortal(
    <div className="user-details" onClick={() => !covered && onClose()}>
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={user.name || user.email}
        className="user-details__box"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="user-details__close" onClick={onClose} aria-label={t('Închide')}>
          <FiX size={18} aria-hidden="true" />
        </button>
        {renderUserCard(user, accentClass, tagClass, tagLabel)}
      </div>
    </div>,
    document.body,
  );
}
