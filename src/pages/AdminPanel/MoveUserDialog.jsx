/**
 * @fileoverview Fereastra din panoul de admin prin care un student e mutat în altă cameră sau alt cămin.
 *
 * Mutarea în alt cămin face contul neaprobat; trebuie aprobat de un admin al noului cămin.
 * Mutarea doar în altă cameră îl păstrează aprobat. Serverul verifică dacă noua cameră există
 * și dacă mai are locuri.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { caminApi } from '@/api/caminApi';
import { usersApi } from '@/api/usersApi';
import { userMessage } from '@/api/errors';
import { toast_error, toast_warn } from '@/utils/Toasts';
import { CAMINE } from '@/config/env';
import FormField from '@/components/FormField/FormField';
import '@/components/ConfirmDialog/ConfirmDialog.scss';
import './MoveUserDialog.scss';

/** Camera: 1–3 cifre. */
const ROOM_RE = /^\d{1,3}$/;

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

  useEffect(() => {
    caminApi
      .names()
      .then((names) => {
        const all = new Set([...names, user.camin].filter(Boolean));
        setCamine([...all].sort((a, b) => order(a) - order(b) || a.localeCompare(b, 'ro', { numeric: true })));
      })
      .catch((err) => {
        setCamine([user.camin].filter(Boolean));
        toast_error(userMessage(err));
      });
  }, [user.camin]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [busy, onClose]);

  const cleanRoom = room.trim();
  const changesCamin = camin !== user.camin;
  const changesRoom = cleanRoom !== user.room;
  const roomError = ROOM_RE.test(cleanRoom) ? null : 'Camera trebuie să fie un număr de maxim 3 cifre.';
  const nothingChanged = !changesCamin && !changesRoom;

  /** Validează și trimite doar ce s-a schimbat (căminul și/sau camera). */
  const handleSave = async () => {
    if (busy) return;
    if (roomError) {
      toast_warn(roomError);
      return;
    }
    if (nothingChanged) {
      toast_warn('Alege alt cămin sau altă cameră.');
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
          ? `${user.name || user.email} a fost mutat în ${camin}, camera ${cleanRoom}. Trebuie aprobat de un administrator din ${camin}.`
          : `${user.name || user.email} a fost mutat în camera ${cleanRoom}.`
      );
    } catch (err) {
      toast_error(userMessage(err));
      setBusy(false);
    }
  };

  return createPortal(
    <div className="confirm-dialog" onClick={() => !busy && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mută utilizatorul"
        className="confirm-dialog__box move-user"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="confirm-dialog__title">Mută utilizatorul</h3>
        <p className="confirm-dialog__text">
          {user.name || user.email} · acum în {user.camin}, camera {user.room}
        </p>

        <div className="form-field">
          <label htmlFor="move-user-camin" className="form-field__label">Cămin</label>
          <select
            id="move-user-camin"
            className="form-field__input"
            value={camin}
            onChange={(e) => setCamin(e.target.value)}
            disabled={busy || camine === null}
          >
            {(camine ?? [user.camin]).map((c) => (
              <option key={c} value={c}>
                {c === user.camin ? `${c} (actual)` : c}
              </option>
            ))}
          </select>
        </div>

        <FormField
          label="Cameră"
          inputMode="numeric"
          autoComplete="off"
          value={room}
          onChange={(e) => setRoom(e.target.value)}
          disabled={busy}
        />

        {changesCamin && (
          <p className="move-user__warning">
            {user.role === 'admin' ? 'Își pierde rolul de administrator. ' : ''}
            Mutat în alt cămin, contul devine neaprobat până îl aprobă un administrator din {camin}.
          </p>
        )}

        <div className="confirm-dialog__actions">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="confirm-dialog__btn confirm-dialog__btn--ghost"
          >
            Renunță
          </button>
          <button
            type="button"
            disabled={busy || nothingChanged}
            onClick={handleSave}
            className="confirm-dialog__btn confirm-dialog__btn--primary"
          >
            {busy ? 'Se salvează...' : 'Mută'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default MoveUserDialog;
