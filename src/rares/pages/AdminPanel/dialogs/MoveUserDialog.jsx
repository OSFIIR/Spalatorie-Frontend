/**
 * @fileoverview Fereastra din panoul de admin prin care un student e mutat în altă cameră sau alt cămin.
 *
 * Mutarea în alt cămin face contul neaprobat; trebuie aprobat de un admin al noului cămin.
 * Mutarea doar în altă cameră îl păstrează aprobat. Serverul verifică dacă noua cameră există
 * și dacă mai are locuri.
 *
 * Camera se alege din camerele căminului selectat (`useRoomOptions` + `RoomPicker`), nu se scrie liber.
 * Când adminul schimbă căminul, camera se golește (nu mai e din lista noului cămin); dacă revine la
 * căminul actual, primește înapoi camera de acum.
 */
import { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';
import { useDialogFocus } from '@rares/hooks/useDialogFocus';
import { caminApi } from '@rares/api/caminApi';
import { usersApi } from '@rares/api/usersApi';
import { userMessage } from '@rares/api/errors';
import { logError } from '@rares/utils/logger';
import { toast_error, toast_warn } from '@rares/utils/Toasts';
import { CAMINE } from '@rares/config/env';
import RoomPicker from '@rares/components/forms/RoomPicker/RoomPicker';
import { useRoomOptions } from '@rares/hooks/useRoomOptions';
import { matchRoom, roomChoiceError } from '@rares/models/roomsModel';
import '@rares/components/ui/ConfirmDialog/ConfirmDialog.scss';
import './MoveUserDialog.scss';
import { t } from '@rares/i18n/i18n';

/**
 * Poziția căminului în lista oficială, pentru sortare.
 *
 * @param {string} name
 * @returns {number}
 */
const order = (name) => {
  const i = CAMINE.indexOf(name);
  return i === -1 ? CAMINE.length : i;
};

/**
 * @param {object} props
 * @param {{ email: string, name: string, camin: string, room: string }} props.user Studentul mutat.
 * @param {() => void} props.onClose
 * @param {(message: string) => void} props.onMoved Chemată după succes, cu mesajul de afișat în panou.
 */
const MoveUserDialog = ({ user, onClose, onMoved }) => {
  const [camine, setCamine] = useState(null);
  const [camin, setCamin] = useState(user.camin);
  const [room, setRoom] = useState(user.room);
  const [busy, setBusy] = useState(false);

  // Focusul tastaturii intră în fereastră și revine la închidere (vezi `hooks/useDialogFocus.js`).
  const panelRef = useRef(null);
  useDialogFocus(panelRef);

  useEffect(() => {
    let active = true;
    caminApi
      .names()
      .then((names) => {
        if (!active) return;
        const all = new Set([...names, user.camin].filter(Boolean));
        setCamine([...all].sort((a, b) => order(a) - order(b) || a.localeCompare(b, 'ro', { numeric: true })));
      })
      .catch((err) => {
        if (!active) return;
        logError('admin:move-camine', err);
        setCamine([user.camin].filter(Boolean));
      });
    return () => {
      active = false;
    };
  }, [user.camin]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [busy, onClose]);

  // Camera se alege din camerele căminului selectat (camerele din intervale și cele speciale).
  const rooms = useRoomOptions(camin);
  // Forma exactă din listă („mansardă” → „Mansardă”, „012” → „12”), ca serverul să recunoască camera.
  const cleanRoom = matchRoom(room, rooms.options ?? []) ?? room.trim();
  const changesCamin = camin !== user.camin;
  const changesRoom = cleanRoom !== user.room;
  const roomError = roomChoiceError(cleanRoom, rooms.options);
  const nothingChanged = !changesCamin && !changesRoom;

  /** Validează și trimite doar ce s-a schimbat (căminul și/sau camera). */
  const handleSave = async () => {
    if (busy) return;
    if (roomError) {
      toast_warn(roomError);
      return;
    }
    if (nothingChanged) {
      toast_warn(t('Alege alt cămin sau altă cameră.'));
      return;
    }
    setBusy(true);
    try {
      await usersApi.move(user.email, {
        camin: changesCamin ? camin : undefined,
        camera: changesCamin || changesRoom ? cleanRoom : undefined,
      });
      onMoved(
        changesCamin
          ? t('{name} a fost mutat în {camin}, camera {room}. Trebuie aprobat de un administrator din {camin}.', {
              name: user.name || user.email,
              camin,
              room: cleanRoom,
            })
          : t('{name} a fost mutat în camera {room}.', { name: user.name || user.email, room: cleanRoom }),
      );
    } catch (err) {
      logError('admin:move-user', err);
      toast_error(userMessage(err));
      setBusy(false);
    }
  };

  return createPortal(
    <div className="confirm-dialog" onClick={() => !busy && onClose()}>
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={t('Mută utilizatorul')}
        className="confirm-dialog__box move-user"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="confirm-dialog__head">
          <h3 className="confirm-dialog__title">{t('Mută utilizatorul')}</h3>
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
        <p className="confirm-dialog__text">
          {t('{name} · acum în {camin}, camera {room}', {
            name: user.name || user.email,
            camin: user.camin,
            room: user.room,
          })}
        </p>

        <div className="form-field">
          <label htmlFor="move-user-camin" className="form-field__label">
            {t('Cămin')}
          </label>
          <select
            id="move-user-camin"
            className="form-field__input"
            value={camin}
            onChange={(e) => {
              // Alt cămin = altă listă de camere: camera de dinainte nu mai e valabilă.
              setRoom(e.target.value === user.camin ? user.room : '');
              setCamin(e.target.value);
            }}
            disabled={busy || camine === null}
          >
            {(camine ?? [user.camin]).map((c) => (
              <option key={c} value={c}>
                {c === user.camin ? t('{camin} (actual)', { camin: c }) : c}
              </option>
            ))}
          </select>
        </div>

        <RoomPicker
          id="move-user-room"
          label={t('Cameră')}
          value={room}
          onChange={setRoom}
          options={rooms.options}
          loading={rooms.loading}
          disabled={busy}
          error={room.trim() && roomError ? roomError : undefined}
        />

        {changesCamin && (
          <p className="move-user__warning">
            {user.role === 'admin' ? t('Își pierde rolul de administrator.') + ' ' : ''}
            {t('Mutat în alt cămin, contul devine neaprobat până îl aprobă un administrator din {camin}.', { camin })}
          </p>
        )}

        <div className="confirm-dialog__actions">
          <button
            type="button"
            disabled={busy || nothingChanged}
            onClick={handleSave}
            className="confirm-dialog__btn confirm-dialog__btn--primary"
          >
            {busy ? t('Se salvează...') : t('Mută')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default MoveUserDialog;
