/**
 * @fileoverview Fereastra deschisă la click pe un slot „Ocupat”: cine a rezervat, camera și telefonul.
 *
 * Telefonul e un link `tel:`, care pe telefon deschide direct apelul.
 * Fereastra e desenată prin portal în `<body>` (vezi explicația din `ConfirmDialog.jsx`).
 */
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '@rares/hooks/useDialogFocus';
import { format } from 'date-fns';
import { FiHome, FiPhone, FiUser, FiX } from 'react-icons/fi';
import './BookingOwnerDialog.scss';
import { dateLocale, t } from '@rares/i18n/i18n';

/**
 * Un rând din lista de detalii: iconiță, etichetă, valoare.
 *
 * @param {{ icon: import('react').ComponentType<{ size?: number }>, label: string, children: import('react').ReactNode }} props
 */
const Row = ({ icon: Icon, label, children }) => (
  <div className="owner-dialog__row">
    <span className="owner-dialog__icon" aria-hidden="true">
      <Icon size={16} />
    </span>
    <span className="owner-dialog__label">{label}</span>
    <span className="owner-dialog__value">{children}</span>
  </div>
);

/**
 * @param {object} props
 * @param {{ start: Date, end: Date, userName: string, room: string, phone: string }} props.booking Rezervarea apăsată.
 * @param {string} [props.machineName] Ex. „Mașina 1”.
 * @param {() => void} props.onClose
 */
export default function BookingOwnerDialog({ booking, machineName, onClose }) {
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

  const when = `${format(booking.start, 'EEEE, dd MMM', { locale: dateLocale() })}, ${format(booking.start, 'HH:mm')} - ${format(booking.end, 'HH:mm')}`;

  return createPortal(
    <div className="owner-dialog" onClick={onClose}>
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="owner-dialog-title"
        className="owner-dialog__box"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="owner-dialog__close" onClick={onClose} aria-label={t('Închide')}>
          <FiX size={18} />
        </button>

        <h3 id="owner-dialog-title" className="owner-dialog__title">
          {t('Interval ocupat')}
        </h3>
        <p className="owner-dialog__when">
          {machineName ? `${machineName} · ` : ''}
          {when}
        </p>

        <div className="owner-dialog__details">
          <Row icon={FiUser} label={t('Rezervat de')}>
            {booking.userName || '—'}
          </Row>
          <Row icon={FiHome} label={t('Camera')}>
            {booking.room || '—'}
          </Row>
          <Row icon={FiPhone} label={t('Telefon')}>
            {booking.phone ? <a href={`tel:${booking.phone}`}>{booking.phone}</a> : '—'}
          </Row>
        </div>

        {/* Fără buton „Am înțeles”: fereastra se închide din X-ul din colț (sau Escape, sau click pe fundal). */}
      </div>
    </div>,
    document.body,
  );
}
