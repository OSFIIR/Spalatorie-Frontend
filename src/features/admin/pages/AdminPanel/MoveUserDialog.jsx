import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { caminApi } from '@/features/camin/caminApi';
import { usersApi } from '@/features/admin/usersApi';
import { userMessage } from '@/core/http/errors';
import { logError } from '@/core/logger';
import { CAMINE } from '@/core/config';
import FormField from '@/shared/components/FormField/FormField';
import '@/shared/components/ConfirmDialog/ConfirmDialog.scss';
import './MoveUserDialog.scss';

const ROOM_RE = /^\d{1,3}$/;

const order = (name) => {
  const i = CAMINE.indexOf(name);
  return i === -1 ? CAMINE.length : i;
};

const MoveUserDialog = ({ user, onClose, onMoved }) => {
  const [camine, setCamine] = useState(null);
  const [camin, setCamin] = useState(user.camin);
  const [room, setRoom] = useState(user.room);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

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

  const cleanRoom = room.trim();
  const changesCamin = camin !== user.camin;
  const changesRoom = cleanRoom !== user.room;
  const roomError = ROOM_RE.test(cleanRoom) ? null : 'Camera trebuie să fie un număr de maxim 3 cifre.';
  const nothingChanged = !changesCamin && !changesRoom;

  const handleSave = async () => {
    if (busy) return;
    if (roomError) {
      setError(roomError);
      return;
    }
    if (nothingChanged) {
      setError('Alege alt cămin sau altă cameră.');
      return;
    }
    setBusy(true);
    setError(null);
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
      logError('admin:move-user', err);
      setError(userMessage(err));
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
            onChange={(e) => {
              setError(null);
              setCamin(e.target.value);
            }}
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
          onChange={(e) => {
            setError(null);
            setRoom(e.target.value);
          }}
          disabled={busy}
        />

        {changesCamin && (
          <p className="move-user__warning">
            {user.role === 'admin' ? 'Își pierde rolul de administrator. ' : ''}
            Mutat în alt cămin, contul devine neaprobat până îl aprobă un administrator din {camin}.
          </p>
        )}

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
