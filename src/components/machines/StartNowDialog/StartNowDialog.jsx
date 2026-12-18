/**
 * @fileoverview Dialogul „Pornește acum” pentru uscătoare (modul „primul venit, primul servit”).
 *
 * O fereastră mică, în mijlocul ecranului. Durata se alege cu − și +, din jumătate în jumătate de oră, iar
 * între butoane apare totalul în ore, ca pe ceas (`1:30`, `2:30`, `3:00`). Dedesubt: ora de start și ora la
 * care se termină. Butoanele merg doar printre duratele primite în `durations`
 * (calculate în `models/startNowModel.js`), deci nu poți alege o durată care trece de închidere sau
 * peste următoarea programare.
 *
 * UN SINGUR STUDENT LA UN USCĂTOR
 * Cât e deschisă fereastra, „ținem” uscătorul (hold): anunțăm serverul ce interval vrem
 * (`PUT /programari/hold`), iar serverul îl trimite live celorlalți. La ei, cardul uscătorului se blochează
 * („Ocupat”, „X pornește acum uscătorul”). Mai exact:
 * - la deschidere și la fiecare schimbare de durată trimitem intervalul (după 300 ms, ca să nu trimitem
 *   la fiecare click pe +);
 * - la fiecare 20 de secunde îl reînnoim, pentru că serverul îl uită după un minut fără veste;
 * - la închidere (X, Escape, click pe fundal, pagină închisă) trimitem o listă goală, deci uscătorul se eliberează imediat;
 * - serverul ține un hold cel mult 5 minute. După aceea răspunde `false`, iar noi închidem fereastra, ca un
 *   student să nu blocheze uscătorul uitând fereastra deschisă.
 * Dacă userul pornește uscătorul, serverul șterge singur hold-ul și pune în loc rezervarea.
 *
 * DOI STUDENȚI ÎN ACELAȘI TIMP
 * Dacă doi studenți deschid fereastra la același uscător aproape simultan, niciunul n-a primit încă vestea
 * live despre celălalt, deci amândouă ferestrele se deschid. Serverul decide: păstrează primul hold, iar
 * pe al doilea îl refuză cu `ExistentProgramare`. La al doilea, fereastra se închide fără mesaj, iar
 * cardul uscătorului arată pe loc „Ocupat de X” (cerem din nou hold-urile cu `refreshHolds`).
 */
import { useEffect, useState, useRef } from 'react';
import { FiMinus, FiPlus, FiX } from 'react-icons/fi';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { useSession } from '@/context/SessionProvider';
import { createBooking } from '@/api/bookingsApi';
import { holdsApi } from '@/api/holdsApi';
import { refreshHolds } from '@/hooks/useHolds';
import { useBookings } from '@/hooks/useBookings';
import { userMessage } from '@/api/errors';
import { checkPromoPopup } from '@/components/popups/PromoPopupHost/promoPopup';
import { toast_error, toast_success, toast_warn } from '@/utils/Toasts';
import { formatClock } from '@/models/settingsModel';
import { START_NOW_STEP, currentSlotStart, formatDuration, startNowRange } from '@/models/startNowModel';
import './StartNowDialog.scss';
import { t } from '@/i18n/i18n';

/** La câte milisecunde reînnoim hold-ul (serverul îl uită după 60 s fără veste). */
const HOLD_REFRESH_MS = 20000;

/** @returns {Date} Azi, la miezul nopții (ziua trimisă în hold). */
const today = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

/**
 * @param {object} props
 * @param {{ id: string, name: string }} props.machine Uscătorul pornit.
 * @param {number[]} props.durations Duratele care se pot alege acum, în minute, crescător (ex. `[30, 60, 90]`).
 * @param {() => void} props.onClose
 * @returns {import('react').ReactPortal}
 */
const StartNowDialog = ({ machine, durations, onClose }) => {
  const { user, activeCamin } = useSession();
  const { reload } = useBookings();
  const [duration, setDuration] = useState(durations.includes(60) ? 60 : durations[0] || 0);
  const [busy, setBusy] = useState(false);

  const start = currentSlotStart(new Date());
  const canStart = durations.includes(duration);
  const canDecrease = durations.includes(duration - START_NOW_STEP);
  const canIncrease = durations.includes(duration + START_NOW_STEP);

  // `onClose` vine ca funcție nouă la fiecare randare a cardului. O ținem într-un ref, ca efectele de mai jos
  // să n-o aibă ca dependență (altfel ar reporni intervalul de reînnoire la fiecare randare).
  // La fel `busy` (dacă tocmai pornim uscătorul, nu închidem fereastra din cauza hold-ului).
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(false);
  useEffect(() => {
    onCloseRef.current = onClose;
    busyRef.current = busy;
  }, [onClose, busy]);

  // Hold-ul pentru durata aleasă: trimis la deschidere, la schimbarea duratei și reînnoit periodic.
  const holdMinutes = canStart ? duration : 0;
  useEffect(() => {
    if (!holdMinutes) return undefined;

    const sendHold = () =>
      holdsApi
        .set(machine.id, today(), [startNowRange(new Date(), holdMinutes)])
        .then((kept) => {
          if (kept === false && !busyRef.current) {
            toast_warn(t('Fereastra a stat deschisă prea mult. Deschide din nou „Pornește acum” dacă vrei uscătorul.'));
            onCloseRef.current();
          }
        })
        .catch((err) => {
          // Alt student a deschis „Pornește acum” la același uscător cu o clipă înaintea ta: serverul
          // păstrează doar primul hold și îl refuză pe al tău. Închidem fereastra, iar cardul arată „Ocupat”.
          if (err?.code === 'ExistentProgramare' && !busyRef.current) {
            refreshHolds();
            onCloseRef.current();
          }
        });

    const debounce = setTimeout(sendHold, 300);
    const refresh = setInterval(sendHold, HOLD_REFRESH_MS);
    return () => {
      clearTimeout(debounce);
      clearInterval(refresh);
    };
  }, [holdMinutes, machine.id]);

  // La închiderea ferestrei (sau a paginii) eliberăm uscătorul pentru ceilalți.
  useEffect(() => {
    const id = machine.id;
    const onPageHide = () => holdsApi.releaseOnUnload(id, today());
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      holdsApi.set(id, today(), []).catch(() => {});
    };
  }, [machine.id]);

  // Focusul tastaturii intră în fereastră și revine la închidere (vezi `hooks/useDialogFocus.js`).
  const panelRef = useRef(null);
  useDialogFocus(panelRef);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const handleStart = async () => {
    setBusy(true);
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    try {
      await createBooking(activeCamin, machine.id, startNowRange(new Date(), duration));
      reload();
      toast_success(t('{machine} a pornit.', { machine: machine.name }));
      onClose();
      // Și pornirea unui uscător contează ca rezervare pentru pop-up-ul „la fiecare N rezervări”.
      checkPromoPopup();
    } catch (err) {
      if (err?.code === 'ExistentProgramare') {
        // Uscătorul a fost luat (sau e ținut de altcineva) între timp: închidem fereastra, iar cardul
        // arată cine îl are. Nu mai e nevoie de un mesaj separat.
        refreshHolds();
        reload();
        onClose();
        return;
      }
      toast_error(userMessage(err));
      setBusy(false);
    }
  };

  let hint = t(
    'Rezervarea pornește de la începutul intervalului curent de 30 min ({start}) și uscătorul se eliberează automat la final.',
    { start: formatClock(start) },
  );
  if (duration === 0) hint = t('Durata trebuie să fie mai mare de 0 minute.');
  else if (!canStart) hint = t('Alege o durată disponibilă pentru acest uscător.');

  return createPortal(
    <div className="start-now" onClick={() => !busy && onClose()}>
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="start-now-title"
        className="start-now__panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="start-now__head">
          <div>
            <p className="start-now__eyebrow">{t('Pornește acum')}</p>
            <h3 id="start-now-title" className="start-now__title">
              {machine.name}
            </h3>
          </div>
          <button
            type="button"
            className="start-now__close"
            onClick={onClose}
            disabled={busy}
            aria-label={t('Închide')}
          >
            <FiX size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Durata: − și + de o parte și de alta, valoarea scrisă în cuvinte („1 h 30 min”), nu ca oră („1:30”). */}
        <div>
          <p className="start-now__label" id="start-now-duration">
            {t('Durată')}
          </p>
          <div className="start-now__duration" role="group" aria-labelledby="start-now-duration">
            <button
              type="button"
              className="start-now__step"
              disabled={busy || !canDecrease}
              onClick={() => setDuration(duration - START_NOW_STEP)}
              aria-label={t('Scade 30 de minute')}
            >
              <FiMinus aria-hidden="true" />
            </button>
            <output className="start-now__total" aria-live="polite">
              {formatDuration(duration)}
            </output>
            <button
              type="button"
              className="start-now__step"
              disabled={busy || !canIncrease}
              onClick={() => setDuration(duration + START_NOW_STEP)}
              aria-label={t('Crește cu 30 de minute')}
            >
              <FiPlus aria-hidden="true" />
            </button>
          </div>
          <p className="start-now__step-note">{t('Pași de 30 de minute')}</p>
        </div>

        {/* Rezumatul, ca listă etichetă → valoare: se citește de sus în jos, aliniat, ca pe o chitanță. */}
        <dl className="start-now__summary">
          <div className="start-now__row">
            <dt>{t('Start')}</dt>
            <dd>{formatClock(start)}</dd>
          </div>
          <div className="start-now__row">
            <dt>{t('Final estimat')}</dt>
            <dd>{canStart ? formatClock(start + duration) : '--:--'}</dd>
          </div>
          <div className="start-now__row">
            <dt>{t('Pe numele')}</dt>
            <dd>
              {user?.name || t('tău')}
              {user?.room && <>, cam. {user.room}</>}
            </dd>
          </div>
          {user?.phone && (
            <div className="start-now__row">
              <dt>{t('Telefon')}</dt>
              <dd>{user.phone}</dd>
            </div>
          )}
        </dl>

        <p className={`start-now__hint${canStart ? '' : ' start-now__hint--warn'}`}>{hint}</p>

        <div className="start-now__actions">
          {/* Fără buton „Renunță”: fereastra se închide din X-ul din colț (sau Escape, sau click pe fundal). */}
          <button
            type="button"
            disabled={busy || !canStart}
            onClick={handleStart}
            className="start-now__button start-now__button--primary"
          >
            {busy ? t('Se pornește...') : t('Pornește acum')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default StartNowDialog;
