/**
 * @fileoverview Cardul unei programări în panoul de admin: mașina, cine a rezervat, progresul și butoanele
 * de anulare (cu motiv) și ștergere.
 */
import { features } from '@/config/features';
import { differenceInMinutes, format } from 'date-fns';
import { FiClock, FiHome, FiTrash2 } from 'react-icons/fi';
import { useState } from 'react';
import { t } from '@/i18n/i18n';
import UserDetailsDialog from '../dialogs/UserDetailsDialog';

/**
 * @param {object} props
 * @param {object} props.booking Programarea.
 * @param {string} [props.accentClass] Culoarea benzii din stânga.
 * @param {boolean} [props.showUserDetails] Face numele rezervantului apăsabil.
 * @param {object} props.admin Starea panoului (vezi `AdminPanel.jsx`).
 * @returns {import('react').JSX.Element}
 */
export default function BookingCard({ booking: b, accentClass = 'adm__kcard--cyan', showUserDetails = false, admin }) {
  const {
    now,
    machinesMap,
    getBookingProgress,
    cancelReasons,
    setCancelReasons,
    busyBookingId,
    reasonErrorId,
    setReasonErrorId,
    handleCancelBooking,
    handleDeleteBooking,
  } = admin;
  const isCancelled = b.status === 'cancelled';
  const isInProgress = !isCancelled && b.start <= now && b.end > now;
  const machine = machinesMap[b.machineId];
  const machineName = machine?.name ?? b.machineId;
  const isDryer = machine?.type === 'dryer';
  const durationMin = Math.max(0, differenceInMinutes(b.end, b.start));
  const { percent, doneSlots, totalSlots: cardSlots } = getBookingProgress(b);
  const reasonValue = isCancelled ? b.cancelReason || '' : (cancelReasons[b.id] ?? '');
  const isBusy = busyBookingId === b.id;
  const [detailsUserId, setDetailsUserId] = useState(null);
  const owner = showUserDetails ? admin.users.find((u) => String(u.id) === String(b.userId)) : null;
  const detailsUser = detailsUserId ? admin.users.find((u) => String(u.id) === String(detailsUserId)) : null;
  const ownerName = owner?.name || b.userName || b.userId || t('Utilizator');

  return (
    <article key={b.id} className={`adm__kcard ${accentClass} ${isCancelled ? 'adm__kcard--cancelled' : ''}`}>
      <div className="adm__kcard-top">
        <div>
          <h4 className="adm__kcard-title">{machineName}</h4>
          <div className="adm__kcard-tags">
            <span className={`adm__kcard-tag ${isDryer ? 'adm__kcard-tag--pink' : 'adm__kcard-tag--cyan'}`}>
              {isDryer ? t('Uscător') : t('Mașină de spălat')}
            </span>
            {isCancelled && <span className="adm__kcard-tag adm__kcard-tag--red">{t('Anulat')}</span>}
          </div>
        </div>
        <span className="adm__kcard-date">{format(b.start, 'dd/MM/yyyy')}</span>
      </div>

      <p className="adm__kcard-desc">
        {t('Rezervat de')}{' '}
        {owner ? (
          <button
            type="button"
            className="adm__kcard-user"
            aria-haspopup="dialog"
            onClick={() => setDetailsUserId(owner.id)}
          >
            {ownerName}
          </button>
        ) : (
          <strong>{ownerName}</strong>
        )}
        {b.room ? t(' (Camera {room})', { room: b.room }) : ''} {t('în intervalul')}{' '}
        <strong>
          {format(b.start, 'HH:mm')} – {format(b.end, 'HH:mm')}
        </strong>
        .
      </p>

      <div className="adm__kcard-meta">
        <span className="adm__kcard-meta-item">
          <FiClock size={14} aria-hidden="true" />
          {durationMin} min
        </span>
        {b.room && (
          <span className="adm__kcard-meta-item">
            <FiHome size={14} aria-hidden="true" />
            {t('Cam. {room}', { room: b.room })}
          </span>
        )}
      </div>

      {isInProgress && (
        <div className="adm__kcard-progress">
          <div className="adm__kcard-progress-row">
            <span className="adm__kcard-progress-pct">{percent}%</span>
            <div className="adm__kcard-progress-track">
              <div className="adm__kcard-progress-fill" style={{ width: `${percent}%` }} />
            </div>
            <span className="adm__kcard-progress-count">
              {doneSlots}/{cardSlots}
            </span>
          </div>
        </div>
      )}

      {features.adminCancelBooking && (
        <div className="adm__kcard-actions" data-tutorial="admin-booking-actions">
          <input
            type="text"
            placeholder={t('Motiv anulare...')}
            value={reasonValue}
            disabled={isCancelled || isBusy}
            onChange={(e) => {
              const val = e.target.value;
              setCancelReasons((prev) => ({ ...prev, [b.id]: val }));
              if (reasonErrorId === b.id) setReasonErrorId(null);
            }}
            className={`adm__kcard-input ${reasonErrorId === b.id ? 'adm__kcard-input--error' : ''}`}
          />
          <div className="adm__kcard-btns">
            <button
              type="button"
              disabled={isCancelled || isBusy}
              onClick={() => handleCancelBooking(b)}
              className="adm__kcard-btn adm__kcard-btn--warn"
            >
              {isCancelled ? t('Anulat') : t('Anulează')}
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleDeleteBooking(b)}
              className="adm__kcard-btn adm__kcard-btn--danger"
              title={t('Șterge definitiv')}
            >
              <FiTrash2 size={14} aria-hidden="true" />
              {t('Șterge')}
            </button>
          </div>
        </div>
      )}

      {detailsUser && <UserDetailsDialog user={detailsUser} admin={admin} onClose={() => setDetailsUserId(null)} />}
    </article>
  );
}
