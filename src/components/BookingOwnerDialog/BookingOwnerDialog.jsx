/**
 * @fileoverview Fereastra deschisă la click pe un slot „Ocupat”: cine a rezervat, camera și telefonul.
 *
 * Telefonul e un link `tel:`, care pe telefon deschide direct apelul.
 * Fereastra e desenată prin portal în `<body>` (vezi explicația din `ConfirmDialog.jsx`).
 */
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { format } from 'date-fns';
import { ro } from 'date-fns/locale';
import { FiHome, FiPhone, FiUser, FiX } from 'react-icons/fi';
import './BookingOwnerDialog.scss';

/**
 * Un rând din lista de detalii: iconiță, etichetă, valoare.
 *
 * @param {{ icon: import('react').ComponentType<{ size?: number }>, label: string, children: import('react').ReactNode }} props
 */
const Row = ({ icon: Icon, label, children }) => (
  <div className="owner-dialog__row">
    <span className="owner-dialog__icon" aria-hidden="true"><Icon size={16} /></span>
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
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const when = `${format(booking.start, 'EEEE, dd MMM', { locale: ro })}, ${format(booking.start, 'HH:mm')} - ${format(booking.end, 'HH:mm')}`;

  return createPortal(
    <div className="owner-dialog" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="owner-dialog-title"
        className="owner-dialog__box"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="owner-dialog__close" onClick={onClose} aria-label="Închide">
          <FiX size={18} />
        </button>

        <h3 id="owner-dialog-title" className="owner-dialog__title">Interval ocupat</h3>
        <p className="owner-dialog__when">{machineName ? `${machineName} · ` : ''}{when}</p>

        <div className="owner-dialog__details">
          <Row icon={FiUser} label="Rezervat de">{booking.userName || '—'}</Row>
          <Row icon={FiHome} label="Camera">{booking.room || '—'}</Row>
          <Row icon={FiPhone} label="Telefon">
            {booking.phone ? <a href={`tel:${booking.phone}`}>{booking.phone}</a> : '—'}
          </Row>
        </div>

        <button type="button" className="owner-dialog__ok" onClick={onClose}>
          Am înțeles
        </button>
      </div>
    </div>,
    document.body
  );
}
