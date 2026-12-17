/**
 * @fileoverview Cardul unei mașini sau al unui uscător din pagina principală: statusul, timpul rămas și butonul.
 *
 * MAȘINILE (și uscătoarele „cu orar”): butonul duce la orar („Vezi Orarul & Rezervă”).
 *
 * USCĂTOARELE „PRIMUL VENIT, PRIMUL SERVIT” (`firstCome`): butonul e „Pornește acum” și deschide `StartNowDialog`.
 * Butonul se blochează când:
 * - uscătorul rulează (are o rezervare în desfășurare);
 * - alt student are deschisă chiar acum fereastra „Pornește acum” la acest uscător (un „hold”, vezi
 *   `hooks/useHolds.js`). Așa doi studenți nu pornesc același uscător în același timp. Dacă celălalt
 *   renunță, hold-ul dispare live și butonul se deblochează singur;
 * - studentul și-a folosit deja limita zilnică la uscătoare (`maxDryerSlotsPerDay`, setată de admin);
 * - spălătoria e închisă sau urmează curând o programare.
 * Dacă uscătorul rulează pe numele tău, butonul devine „Oprește uscătorul”.
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { format, isSameDay } from 'date-fns';
import { useSession } from '@rares/context/SessionProvider';
import { useBookings } from '@rares/hooks/useBookings';
import { useMaintenances } from '@rares/hooks/useMaintenances';
import { useCountdown } from '@rares/hooks/useCountdown';
import { availableDurations, dryerSlotsUsed, formatCountdown } from '@rares/models/startNowModel';
import { holdsForMachine } from '@rares/api/holdsApi';
import {
  getMaintenancePeriodParts,
  isFullyBlockedByMaintenance,
  isMaintenanceActiveAt,
  nextMaintenanceTransitionMs,
} from '@rares/api/maintenanceApi';
import { SLOT_MINUTES, formatDuration } from '@rares/models/settingsModel';
import MachineIcon from '@rares/components/machines/MachineIcon/MachineIcon';
import StartNowDialog from '@rares/components/machines/StartNowDialog/StartNowDialog';
import ConfirmDialog from '@rares/components/ui/ConfirmDialog/ConfirmDialog';
import { deleteBooking } from '@rares/api/bookingsApi';
import { userMessage } from '@rares/api/errors';
import { toast_error, toast_success } from '@rares/utils/Toasts';
import './MachineCard.scss';
import { t } from '@rares/i18n/i18n';
import { Skeleton, Val } from '@rares/components/ui/Skeleton/Skeleton';

/**
 * @param {object} props
 * @param {{ id: string, name: string, type: 'washer' | 'dryer', enabled?: boolean }} props.machine
 * @param {() => void} props.onSelect Deschide orarul mașinii.
 * @param {boolean} [props.firstCome] Uscător în modul „primul venit, primul servit”.
 * @param {{ openMinutes: number, closeMinutes: number, maxDryerSlotsPerDay: number } | null} [props.settings]
 * @param {Array<object>} [props.holds] Hold-urile tuturor din cămin (de la `useHolds`, prin `MachineList`).
 * @returns {import('react').JSX.Element}
 */
const MachineCard = ({ machine, onSelect, firstCome = false, settings = null, holds = [] }) => {
  const { isApproved } = useSession();
  const { bookings, reload, loading: bookingsLoading } = useBookings();
  const maintenances = useMaintenances(machine.id);
  const [now, setNow] = useState(new Date());
  const [startOpen, setStartOpen] = useState(false);
  const [stopOpen, setStopOpen] = useState(false);
  const [stopping, setStopping] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 15000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') setNow(new Date());
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  useEffect(() => {
    const delay = nextMaintenanceTransitionMs(maintenances, now);
    if (delay == null) return undefined;
    const timer = setTimeout(() => setNow(new Date()), Math.min(delay, 2147483647));
    return () => clearTimeout(timer);
  }, [maintenances, now]);

  const mine = bookings.filter((b) => b.machineId === machine.id && b.status === 'active');
  const activeBooking = mine.find((b) => b.start <= now && now < b.end);
  const nextBooking = mine.filter((b) => b.start > now && isSameDay(b.start, now)).sort((a, b) => a.start - b.start)[0];

  const busyUntil = activeBooking ? activeBooking.end : null;
  const secondsLeft = useCountdown(busyUntil);

  const dayKey = format(now, 'yyyy-MM-dd');
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const activeMaint = maintenances.find((m) => isMaintenanceActiveAt(m, now)) || null;
  const inMaintenance = Boolean(activeMaint);
  const isScheduleMachine = !firstCome;
  const fullyBlockedByMaint = isScheduleMachine && isFullyBlockedByMaintenance(maintenances, settings, now);

  const isDisabled = machine.enabled === false || inMaintenance;
  const isScheduleUnavailable = isScheduleMachine && (machine.enabled === false || fullyBlockedByMaint);
  const isBusy = !isDisabled && Boolean(activeBooking) && secondsLeft > 0;

  const maintPeriod = activeMaint ? getMaintenancePeriodParts(activeMaint, settings) : null;

  let statusText = t('Disponibil');
  let statusMod = 'machine-card__status-value--available';
  if (machine.enabled === false || inMaintenance) {
    statusText = t('Indisponibil');
    statusMod = 'machine-card__status-value--disabled';
  } else if (isBusy) {
    statusText = t('În utilizare');
    statusMod = 'machine-card__status-value--busy';
  }

  // „Pornește acum” trebuie să se termine înainte de următoarea programare SAU mentenanță de azi
  // (serverul refuză altfel). Luăm cea mai apropiată dintre ele.
  const nextBookingMin = nextBooking ? nextBooking.start.getHours() * 60 + nextBooking.start.getMinutes() : null;
  const nextMaintMin = maintenances
    .filter((m) => dayKey >= m.startDate && dayKey <= (m.endDate || m.startDate) && m.startMinutes > nowMin)
    .reduce((min, m) => (min == null ? m.startMinutes : Math.min(min, m.startMinutes)), null);
  const upcoming = [nextBookingMin, nextMaintMin].filter((v) => v != null);
  const nextStart = upcoming.length ? Math.min(...upcoming) : null;

  // Limita zilnică la uscătoare: cât a folosit deja userul azi (pe orice uscător) și cât îi mai rămâne.
  const dryerLimit = settings?.maxDryerSlotsPerDay ?? 0;
  const dryerLeft = firstCome ? Math.max(0, dryerLimit - dryerSlotsUsed(bookings, now)) : 0;
  const durations = firstCome && settings ? availableDurations(now, settings, nextStart, dryerLeft * SLOT_MINUTES) : [];

  // Alt student are deschisă fereastra „Pornește acum” la acest uscător (hold-urile tale nu apar aici).
  const heldBy = firstCome ? holdsForMachine(holds, machine.id, now).find((h) => h.end > now) : null;
  const isHeld = !isDisabled && !isBusy && Boolean(heldBy);

  const holderName = heldBy?.name || 'alt student';
  if (isHeld) {
    statusText = t('Ocupat de {name}', { name: holderName });
    statusMod = 'machine-card__status-value--busy';
  }

  const canStart = firstCome && !isDisabled && !isBusy && !isHeld && isApproved && durations.length > 0;

  // Doar aparatele libere au butonul plin (vezi MachineCard.scss).
  let cardMod = '';
  if (firstCome ? isDisabled : isScheduleUnavailable) cardMod = 'machine-card--unavailable';
  else if (isBusy || isHeld || inMaintenance) cardMod = 'machine-card--busy';

  let hint = null;
  if (firstCome && !isDisabled) {
    if (isBusy) hint = t('Se eliberează la {time}.', { time: format(busyUntil, 'HH:mm') });
    else if (isHeld)
      hint = t('{name} își alege acum durata. Dacă renunță sau pleacă din pagină, uscătorul se eliberează singur.', {
        name: holderName,
      });
    else if (!isApproved) hint = t('Poți porni uscătorul după ce contul tău e aprobat.');
    else if (dryerLeft === 0)
      hint = t('Ai folosit azi toată limita la uscătoare ({duration}).', {
        duration: formatDuration(dryerLimit * SLOT_MINUTES),
      });
    else if (durations.length === 0)
      hint = t('Spălătoria e închisă acum sau uscătorul e rezervat ori în mentenanță în curând.');
    else hint = t('Primul venit, primul servit: uscătorul nu se rezervă din timp.');
  }

  /** Uscătorul rulează acum pe numele userului logat: îl poate opri, ca să-l elibereze pentru alții. */
  const canStop = firstCome && isBusy && activeBooking?.mine;

  let buttonText = t('Vezi orarul & rezervă');
  if (firstCome) {
    if (isDisabled) buttonText = t('Indisponibil');
    else if (canStop) buttonText = t('Oprește uscătorul');
    else if (isHeld) buttonText = t('Ocupat acum');
    else buttonText = isBusy ? t('Ocupat') : t('Pornește acum');
  } else if (isScheduleUnavailable) {
    buttonText = t('Indisponibil');
  }

  const handleClick = () => {
    if (canStop) setStopOpen(true);
    else if (firstCome) setStartOpen(true);
    else onSelect();
  };

  /** Șterge rezervarea în desfășurare; uscătorul devine liber imediat, live, pentru toți. */
  const handleStop = async () => {
    setStopping(true);
    try {
      await deleteBooking(activeBooking.id);
      toast_success(t('{machine} a fost oprit și e liber acum.', { machine: machine.name }));
      setStopOpen(false);
      reload();
    } catch (err) {
      toast_error(userMessage(err));
    }
    setStopping(false);
  };

  return (
    <div className={`machine-card ${cardMod}`} data-tutorial-machine={machine.id}>
      <div className="machine-card__icon">
        <MachineIcon type={machine.type} size={28} />
      </div>

      <h3 className="machine-card__title">{machine.name}</h3>

      <p className="machine-card__status">
        {/* Starea (liber / ocupat) se află din programări: până vin, un bloc gri în locul ei. */}
        <span className={`machine-card__status-value ${statusMod}`}>
          <Val loading={bookingsLoading} width="5rem">
            {statusText}
          </Val>
        </span>
      </p>

      {maintPeriod && !bookingsLoading && (
        <div className="machine-card__maint">
          <p className="machine-card__maint-label">{t('Mentenanță')}</p>
          <p className="machine-card__maint-date">{maintPeriod.dateLabel}</p>
          <p className="machine-card__maint-time">{maintPeriod.timeLabel}</p>
        </div>
      )}

      {isBusy && !bookingsLoading && (
        <div className="machine-card__timer">
          <p className="machine-card__timer-label">{t('Timp rămas')}</p>
          <p className="machine-card__timer-value">{formatCountdown(secondsLeft)}</p>
        </div>
      )}

      {/* Explicația stă DEASUPRA butonului, nu sub el: butonul e împins mereu jos în card
          (`margin-top: auto`), deci pe un rând de carduri toate butoanele stau la aceeași
          înălțime, chiar dacă doar unele carduri au explicație sau textele au lungimi diferite. */}
      {hint && !bookingsLoading && <p className="machine-card__hint">{hint}</p>}

      {/* La „primul venit” butonul (Pornește / Oprește) depinde de programări, deci așteaptă și el. */}
      {firstCome && bookingsLoading ? (
        <Skeleton height="3rem" radius="0.75rem" className="machine-card__btn-skeleton" />
      ) : isScheduleMachine && !isScheduleUnavailable ? (
        <Link to={`/masini/${machine.id}`} state={{ machine }} className="machine-card__btn">
          {buttonText}
        </Link>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          disabled={firstCome ? !canStart && !canStop : isScheduleUnavailable}
          data-tutorial-dryer-action={firstCome ? 'true' : undefined}
          className={`machine-card__btn ${canStop ? 'machine-card__btn--stop' : ''}`}
        >
          {buttonText}
        </button>
      )}

      {stopOpen && (
        <ConfirmDialog
          title={t('Oprești uscătorul?')}
          text={t('Rezervarea ta se anulează și uscătorul devine liber imediat pentru ceilalți.')}
          confirmLabel={t('Da, oprește')}
          danger
          busy={stopping}
          onConfirm={handleStop}
          onClose={() => setStopOpen(false)}
          details={[
            { label: t('Aparat'), value: machine.name },
            { label: t('Interval'), value: `${format(activeBooking.start, 'HH:mm')} - ${format(activeBooking.end, 'HH:mm')}` },
          ]}
        />
      )}

      {startOpen && <StartNowDialog machine={machine} durations={durations} onClose={() => setStartOpen(false)} />}
    </div>
  );
};

export default MachineCard;
