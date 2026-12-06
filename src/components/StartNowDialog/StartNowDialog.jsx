/**
 * @fileoverview Fereastra „Pornește acum” pentru uscătoare (modul „primul venit, primul servit”).
 *
 * CE FACE
 * Studentul alege cât durează programul uscătorului (30 min – 2 h) și confirmă. Creăm o programare obișnuită, de la
 * începutul intervalului curent (vezi `models/startNowModel.js`), prin `bookingsApi.create`, aceeași funcție ca la
 * orar. De aceea totul merge automat: uscătorul apare ocupat la toți (live), primești emailul de confirmare, iar
 * rezervarea apare în „Rezervările mele” cu timpul rămas.
 *
 * NOTIFICAREA DE FINAL
 * La confirmare cerem browserului permisiunea de a afișa notificări (o singură dată; dacă ai răspuns deja, nu mai
 * întreabă). Dacă o dai, primești „Uscătorul 1 a terminat” când expiră timpul, cât timp aplicația e deschisă
 * (vezi `hooks/useFinishNotifications.js`). Dacă o refuzi, rămâne doar countdown-ul.
 *
 * DURATELE
 * Le primește gata calculate de la cardul uscătorului (`durations`), care știe programul căminului și dacă mai urmează
 * o programare azi. Așa nu oferim niciodată o durată pe care serverul ar refuza-o.
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { bookingsApi } from '@/api/bookingsApi';
import { userMessage } from '@/api/errors';
import { logError } from '@/utils/logger';
import { formatClock, formatDuration } from '@/models/settingsModel';
import { currentSlotStart, startNowRange } from '@/models/startNowModel';
import { useSession } from '@/context/SessionProvider';
import './StartNowDialog.scss';

/**
 * Cere permisiunea pentru notificări, dacă browserul le are și userul n-a răspuns încă.
 * Nu blocăm nimic dacă refuză sau dacă browserul nu le suportă.
 */
const askNotificationPermission = () => {
  try {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  } catch {
    /* unele browsere (ex. Safari vechi) aruncă eroare aici; notificările sunt opționale */
  }
};

/**
 * @param {object} props
 * @param {{ id: string, name: string }} props.machine Uscătorul.
 * @param {number[]} props.durations Duratele permise acum, în minute (ex. `[30, 60, 90]`).
 * @param {() => void} props.onClose Închide fereastra fără să pornească nimic.
 * @param {(range: { start: Date, end: Date }) => void} [props.onStarted] Chemată după ce programarea a fost creată.
 * @returns {import('react').JSX.Element}
 */
const StartNowDialog = ({ machine, durations, onClose, onStarted }) => {
  const { user } = useSession();
  const [duration, setDuration] = useState(durations.includes(60) ? 60 : (durations[0] ?? 0));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const start = currentSlotStart(new Date());
  const canStart = duration > 0 && durations.includes(duration);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [busy, onClose]);

  const handleStart = async () => {
    if (busy || !canStart) return;
    setBusy(true);
    setError(null);
    askNotificationPermission();
    try {
      // calculăm intervalul în momentul confirmării, nu la deschiderea ferestrei (poate a trecut un minut între timp)
      const range = startNowRange(new Date(), duration);
      await bookingsApi.create(machine.id, [range]);
      onStarted?.(range);
      onClose();
    } catch (err) {
      logError('start-now', err);
      setError(userMessage(err));
      setBusy(false);
    }
  };

  return createPortal(
    <div className="start-now" onClick={() => !busy && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="start-now-title"
        className="start-now__panel"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="start-now-title" className="start-now__title">Pornește {machine.name}</h3>

        <div className="start-now__cards">
          <section className="start-now__card start-now__card--user">
            <h4>Utilizator</h4>
            <strong>{user?.name || 'Utilizator'}</strong>
            {user?.room && <p>Camera {user.room}</p>}
            {user?.phone && <p>{user.phone}</p>}
          </section>

          <section className="start-now__card">
            <h4>Uscător</h4>
            <strong>{machine.name}</strong>
          </section>

          <section className="start-now__card start-now__card--duration">
            <h4>Durata</h4>
            <div className="start-now__duration-fields">
              <label>
                <span className="start-now__sr-only">Ore</span>
                <input
                  type="number"
                  min="0"
                  max="2"
                  step="1"
                  value={Math.floor(duration / 60)}
                  disabled={busy}
                  onChange={(event) => {
                    const hours = Number(event.target.value);
                    setDuration((Number.isFinite(hours) ? hours : 0) * 60 + (duration % 60));
                  }}
                />
                <span>ore</span>
              </label>
              <label>
                <span className="start-now__sr-only">Minute</span>
                <input
                  type="number"
                  min="0"
                  max="30"
                  step="30"
                  value={duration % 60}
                  disabled={busy}
                  onChange={(event) => {
                    const minutes = Number(event.target.value);
                    setDuration((Math.floor(duration / 60) * 60) + (Number.isFinite(minutes) ? minutes : 0));
                  }}
                />
                <span>min</span>
              </label>
            </div>
          </section>

          <section className="start-now__card">
            <h4>Start</h4>
            <span className="start-now__time">{formatClock(start)}</span>
          </section>

          <section className="start-now__card">
            <h4>Final estimat</h4>
            <span className="start-now__time start-now__time--end">{canStart ? formatClock(start + duration) : '--:--'}</span>
          </section>
        </div>

        <p className="start-now__hint" role={canStart ? undefined : 'alert'}>
          {canStart
            ? `Durata selectată: ${formatDuration(duration)}. Uscătorul se eliberează automat la final.`
            : duration === 0
              ? 'Durata trebuie să fie mai mare de 0 minute.'
              : 'Alege o durată disponibilă pentru acest uscător.'}
        </p>

        {error && <p role="alert" className="start-now__error">{error}</p>}

        <div className="start-now__actions">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="start-now__button start-now__button--ghost"
          >
            Renunță
          </button>
          <button
            type="button"
            disabled={busy || !canStart}
            onClick={handleStart}
            className="start-now__button start-now__button--primary"
          >
            {busy ? 'Se pornește...' : 'Pornește acum'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default StartNowDialog;
