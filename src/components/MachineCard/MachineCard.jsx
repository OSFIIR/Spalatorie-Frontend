/**
 * @fileoverview Cardul unei mașini pe pagina principală: iconiță, nume, status și butonul de acțiune.
 *
 * CUM AFLĂ STATUSUL?
 * Se abonează la programările de azi ale mașinii și la mentenanțele ei. `checkStatus` verifică dacă
 * ACUM e cineva programat (→ „În utilizare” + timp rămas) sau e mentenanță (→ „Indisponibil”).
 * Un `setInterval` reface calculul în fiecare minut, fără cereri noi, ca statusul să se schimbe singur.
 *
 * DOUĂ FELURI DE CARD
 * - Normal (mașinile de spălat și uscătoarele cu orar): butonul „Vezi Orarul & Rezervă” duce la orarul mașinii.
 * - Uscător în modul „primul venit, primul servit” (`firstCome`): nu are orar. Când e liber, butonul e
 *   „Pornește acum” și deschide `StartNowDialog`; când e ocupat, arată ora la care se eliberează, iar timpul rămas
 *   scade la fiecare secundă (`useCountdown`).
 *
 * De ce variabile simple (`let bookings`) și nu state? Ele sunt doar „ultimele date primite”, folosite
 * în calcul. Ce se vede pe ecran (`isAvailable`, `busyUntil`...) e în state, deci React redesenează.
 */
import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { bookingsApi } from '@/api/bookingsApi';
import { maintenanceApi } from '@/api/maintenanceApi';
import { logError } from '@/utils/logger';
import { useSession } from '@/context/SessionProvider';
import { useCountdown } from '@/hooks/useCountdown';
import { availableDurations, formatCountdown } from '@/models/startNowModel';
import MachineIcon from '@/components/MachineIcon/MachineIcon';
import StartNowDialog from '@/components/StartNowDialog/StartNowDialog';
import './MachineCard.scss';

/**
 * @param {object} props
 * @param {{ id: string, name: string, type: 'washer' | 'dryer', enabled: boolean }} props.machine
 * @param {() => void} props.onSelect Chemată la „Vezi Orarul & Rezervă”.
 * @param {boolean} [props.firstCome] Uscător în modul „primul venit, primul servit” (fără orar).
 * @param {{ openMinutes: number, closeMinutes: number }} [props.settings] Programul căminului; necesar în modul
 *   `firstCome`, ca „Pornește acum” să ofere doar durate care se termină până la închidere.
 */
const MachineCard = ({ machine, onSelect, firstCome = false, settings = null }) => {
  const { isApproved } = useSession();
  const [isAvailable, setIsAvailable] = useState(true);
  const [inMaintenanceNow, setInMaintenanceNow] = useState(false);
  /** Când se termină programarea care rulează acum (`null` = nimeni nu folosește aparatul). */
  const [busyUntil, setBusyUntil] = useState(null);
  /** Minutul (de la miezul nopții) la care începe următoarea programare de azi, sau `null`. */
  const [nextStartMinutes, setNextStartMinutes] = useState(null);
  /** Ora curentă, reîmprospătată o dată pe minut, ca duratele din „Pornește acum” să fie mereu corecte. */
  const [now, setNow] = useState(() => new Date());
  const [startOpen, setStartOpen] = useState(false);

  const secondsLeft = useCountdown(busyUntil);
  const isDisabled = machine.enabled === false;
  const today = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    if (!machine?.id) return;

    let bookings = [];
    let maintenances = [];

    const checkStatus = () => {
      const current = new Date();
      setNow(current);
      const active = bookings.filter((b) => b.status !== 'cancelled');
      const activeBooking = active.find((b) => current >= b.start && current < b.end);
      const next = active
        .filter((b) => b.start > current && format(b.start, 'yyyy-MM-dd') === format(current, 'yyyy-MM-dd'))
        .sort((a, b) => a.start - b.start)[0];
      setNextStartMinutes(next ? next.start.getHours() * 60 + next.start.getMinutes() : null);

      if (activeBooking) {
        setIsAvailable(false);
        setInMaintenanceNow(false);
        setBusyUntil(activeBooking.end);
        return;
      }

      const dayKey = format(current, 'yyyy-MM-dd');
      const nowMin = current.getHours() * 60 + current.getMinutes();
      const activeMaint = maintenances.some((m) => {
        const endDate = m.endDate || m.startDate;
        if (dayKey < m.startDate || dayKey > endDate) return false;
        return nowMin >= m.startMinutes && nowMin < m.endMinutes;
      });

      setInMaintenanceNow(activeMaint);
      setIsAvailable(!activeMaint);
      setBusyUntil(null);
    };

    const unsubBookings = bookingsApi.subscribeMachineBookings(
      machine.id,
      new Date(`${today}T00:00:00`),
      (list) => {
        bookings = list;
        checkStatus();
      },
      (error) => logError('machine-card', error)
    );

    const unsubMaint = maintenanceApi.subscribeMachine(
      machine.id,
      (list) => {
        maintenances = list;
        checkStatus();
      },
      (error) => logError('machine-card:maintenance', error)
    );

    const interval = setInterval(checkStatus, 60000);

    return () => {
      unsubBookings();
      unsubMaint();
      clearInterval(interval);
    };
  }, [machine.id, today]);

  /* Programarea s-a terminat între două verificări de minut: countdown-ul a ajuns la 0, deci aparatul e liber. */
  const busy = !isAvailable && !inMaintenanceNow && !(busyUntil && secondsLeft === 0);

  const statusMod = isDisabled || inMaintenanceNow
    ? 'machine-card__status-value--disabled'
    : busy
      ? 'machine-card__status-value--busy'
      : 'machine-card__status-value--available';

  const statusText = isDisabled || inMaintenanceNow
    ? 'Indisponibil (În mentenanță)'
    : busy
      ? 'În utilizare'
      : 'Disponibil';

  /* Duratele pe care le poate alege studentul acum (goale = spălătoria e închisă sau urmează o programare). */
  const durations = firstCome && settings ? availableDurations(now, settings, nextStartMinutes) : [];
  const canStart = firstCome && !isDisabled && !inMaintenanceNow && !busy && isApproved && durations.length > 0;

  /** Textul de sub buton în modul „primul venit”, care explică de ce nu se poate porni acum. */
  const firstComeHint = () => {
    if (!firstCome || isDisabled || inMaintenanceNow) return null;
    if (busy) return busyUntil ? `Se eliberează la ${format(busyUntil, 'HH:mm')}.` : null;
    if (!isApproved) return 'Poți porni uscătorul după ce contul tău e aprobat.';
    if (durations.length === 0) return 'Spălătoria e închisă acum sau uscătorul e rezervat în curând.';
    return 'Primul venit, primul servit: uscătorul nu se rezervă din timp.';
  };
  const hint = firstComeHint();

  return (
    <div className={`machine-card ${isDisabled ? 'machine-card--disabled' : ''}`}>
      <div className="machine-card__icon">
        <MachineIcon type={machine.type} size={34} />
      </div>

      <h3 className="machine-card__title">{machine.name}</h3>

      <p className="machine-card__status">
        Status:{' '}
        <span className={`machine-card__status-value ${statusMod}`}>
          {statusText}
        </span>
      </p>

      {!isDisabled && busy && (
        <div className="machine-card__timer">
          <p className="machine-card__timer-label">Timp rămas</p>
          <p className="machine-card__timer-value" aria-live="off">
            {formatCountdown(secondsLeft)}
          </p>
        </div>
      )}

      {firstCome ? (
        <button
          type="button"
          onClick={() => canStart && setStartOpen(true)}
          disabled={!canStart}
          className="machine-card__btn"
        >
          {isDisabled || inMaintenanceNow ? 'Indisponibil' : busy ? 'Ocupat' : 'Pornește acum'}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => !isDisabled && onSelect()}
          disabled={isDisabled}
          className="machine-card__btn"
        >
          {isDisabled ? 'Indisponibil' : 'Vezi Orarul & Rezervă'}
        </button>
      )}

      {hint && <p className="machine-card__hint">{hint}</p>}

      {startOpen && (
        <StartNowDialog machine={machine} durations={durations} onClose={() => setStartOpen(false)} />
      )}
    </div>
  );
};

export default MachineCard;
