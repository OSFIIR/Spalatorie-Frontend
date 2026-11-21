/**
 * @fileoverview Cardul „Căminul” din profil: mutarea userului în alt cămin.
 *
 * FLUX ÎN DOI PAȘI
 * 1. „Schimbă căminul” verifică datele și deschide o fereastră de confirmare (`confirming`).
 * 2. „Da, mută-mă” trimite cererea. Mutarea are consecințe (contul redevine neaprobat, un admin își
 *    pierde rolul), de aceea cerem confirmare explicită.
 * După succes, sesiunea primește userul cu noul cămin: cache-ul se golește și toată aplicația
 * afișează automat datele noului cămin.
 */
import { useEffect, useState } from 'react';
import { FiHome } from 'react-icons/fi';
import { useSession } from '@/context/SessionProvider';
import { caminApi } from '@/api/caminApi';
import { userMessage } from '@/api/errors';
import { logError } from '@/utils/logger';
import { CAMINE } from '@/config/env';
import FormField from '@/components/FormField/FormField';
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog';

/** Camera: 1–3 cifre. */
const ROOM_RE = /^\d{1,3}$/;

/**
 * Poziția căminului în lista oficială, pentru sortare (P1, P2, ... în ordinea corectă, nu alfabetică).
 *
 * @param {string} name
 * @returns {number}
 */
const order = (name) => {
  const i = CAMINE.indexOf(name);
  return i === -1 ? CAMINE.length : i;
};

/**
 * @returns {import('react').JSX.Element}
 */
const ChangeCaminCard = () => {
  const { user, changeCamin } = useSession();
  const [camine, setCamine] = useState(null);
  const [camin, setCamin] = useState('');
  const [room, setRoom] = useState('');
  const [showErrors, setShowErrors] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    caminApi
      .names()
      .then((names) => {
        if (!active) return;
        setCamine(
          [...new Set(names)]
            .filter((name) => name !== user?.camin)
            .sort((a, b) => order(a) - order(b) || a.localeCompare(b, 'ro', { numeric: true }))
        );
      })
      .catch((err) => {
        if (!active) return;
        logError('profile:camine', err);
        setCamine([]);
        setError(userMessage(err));
      });
    return () => {
      active = false;
    };
  }, [user?.camin]);

  const list = camine ?? [];
  const errors = {
    ...(list.includes(camin) ? {} : { camin: 'Alege noul cămin.' }),
    ...(ROOM_RE.test(room.trim()) ? {} : { room: 'Camera trebuie să fie un număr de maxim 3 cifre.' }),
  };
  const visible = showErrors ? errors : {};
  const isAdmin = user?.role === 'ADMIN';

  /** Pasul 1: validează și deschide confirmarea. */
  const handleContinue = () => {
    setError(null);
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }
    setConfirming(true);
  };

  /** Pasul 2: trimite mutarea. */
  const handleConfirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await changeCamin({ camin, room: room.trim() });
    } catch (err) {
      logError('profile:change-camin', err);
      setError(userMessage(err));
      setConfirming(false);
      setBusy(false);
    }
  };

  return (
    <section className="profile-page__card">
      <h3 className="profile-page__card-title">
        <FiHome size={18} aria-hidden="true" />
        Căminul
      </h3>
      <p className="profile-page__card-desc">
        Acum ești în căminul <strong>{user?.camin}</strong>, camera {user?.room}. Dacă te-ai mutat, alege noul cămin și
        camera. După mutare, contul trebuie aprobat de un administrator al noului cămin.
      </p>

      <div className="form-field">
        <label htmlFor="profile-camin" className="form-field__label">Noul cămin</label>
        <select
          id="profile-camin"
          className={`form-field__input ${visible.camin ? 'form-field__input--invalid' : ''}`}
          value={camin}
          onChange={(e) => {
            setError(null);
            setCamin(e.target.value);
          }}
          disabled={busy || camine === null || list.length === 0}
        >
          <option value="">{camine === null ? 'Se încarcă căminele...' : 'Alege căminul'}</option>
          {list.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {camine !== null && list.length === 0 && !error && (
          <p className="form-field__hint">Nu există alt cămin înregistrat în aplicație.</p>
        )}
        {visible.camin && list.length > 0 && <p className="form-field__error">{visible.camin}</p>}
      </div>

      <FormField
        label="Camera în noul cămin"
        inputMode="numeric"
        autoComplete="off"
        value={room}
        onChange={(e) => {
          setError(null);
          setRoom(e.target.value);
        }}
        disabled={busy}
        error={visible.room}
      />

      {error && !confirming && (
        <p role="alert" className="profile-page__status profile-page__status--error">{error}</p>
      )}

      <button
        type="button"
        className="profile-page__btn profile-page__btn--primary"
        onClick={handleContinue}
        disabled={busy || list.length === 0}
      >
        Schimbă căminul
      </button>

      {confirming && (
        <ConfirmDialog
          title="Te muți în alt cămin?"
          text={
            isAdmin
              ? `Te muți în ${camin}, camera ${room.trim()}. Pierzi rolul de administrator în ${user?.camin}, iar contul trebuie aprobat din nou de un administrator din ${camin}.`
              : `Te muți în ${camin}, camera ${room.trim()}. Până te aprobă un administrator din ${camin}, nu vei putea face rezervări.`
          }
          confirmLabel="Da, mută-mă"
          cancelLabel="Renunță"
          danger
          busy={busy}
          onConfirm={handleConfirm}
          onClose={() => setConfirming(false)}
        />
      )}
    </section>
  );
};

export default ChangeCaminCard;
