/**
 * @fileoverview Cardul unei mașini pe pagina principală: iconiță, nume, status și buton spre orar.
 *
 * CUM AFLĂ STATUSUL?
 * Se abonează la programările de azi ale mașinii și la mentenanțele ei. `checkStatus` verifică dacă
 * ACUM e cineva programat (→ „În utilizare” + minute rămase) sau e mentenanță (→ „Indisponibil”).
 * Un `setInterval` reface calculul în fiecare minut, fără cereri noi, ca timpul rămas să scadă singur.
 *
 * De ce variabile simple (`let bookings`) și nu state? Ele sunt doar „ultimele date primite”, folosite
 * în calcul. Ce se vede pe ecran (`isAvailable`, `timeRemaining`) e în state, deci React redesenează.
 */
import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { bookingsApi } from '@/api/bookingsApi';
import { maintenanceApi } from '@/api/maintenanceApi';
import { logError } from '@/utils/logger';
import MachineIcon from '@/components/MachineIcon/MachineIcon';
import './MachineCard.scss';

/**
 * @param {object} props
 * @param {{ id: string, name: string, type: 'washer' | 'dryer', enabled: boolean }} props.machine
 * @param {() => void} props.onSelect Chemată la „Vezi Orarul & Rezervă”.
 */
const MachineCard = ({ machine, onSelect }) => {
  const [isAvailable, setIsAvailable] = useState(true);
  const [inMaintenanceNow, setInMaintenanceNow] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);

  const isDisabled = machine.enabled === false;
  const today = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    if (!machine?.id) return;

    let bookings = [];
    let maintenances = [];

    const checkStatus = () => {
      const now = new Date();
      const activeBooking = bookings.find(
        (b) => b.status !== 'cancelled' && now >= b.start && now < b.end
      );

      if (activeBooking) {
        setIsAvailable(false);
        setInMaintenanceNow(false);
        const diffMs = activeBooking.end.getTime() - now.getTime();
        setTimeRemaining(Math.ceil(diffMs / (1000 * 60)));
        return;
      }

      const dayKey = format(now, 'yyyy-MM-dd');
      const nowMin = now.getHours() * 60 + now.getMinutes();
      const activeMaint = maintenances.some((m) => {
        const endDate = m.endDate || m.startDate;
        if (dayKey < m.startDate || dayKey > endDate) return false;
        return nowMin >= m.startMinutes && nowMin < m.endMinutes;
      });

      setInMaintenanceNow(activeMaint);
      setIsAvailable(!activeMaint);
      setTimeRemaining(0);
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

  const statusMod = isDisabled || inMaintenanceNow
    ? 'machine-card__status-value--disabled'
    : isAvailable
      ? 'machine-card__status-value--available'
      : 'machine-card__status-value--busy';

  const statusText = isDisabled || inMaintenanceNow
    ? 'Indisponibil (În mentenanță)'
    : isAvailable
      ? 'Disponibil'
      : 'În utilizare';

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

      {!isDisabled && !isAvailable && !inMaintenanceNow && (
        <div className="machine-card__timer">
          <p className="machine-card__timer-label">Timp estimat rămas</p>
          <p className="machine-card__timer-value">{timeRemaining} minute</p>
        </div>
      )}

      <button
        type="button"
        onClick={() => !isDisabled && onSelect()}
        disabled={isDisabled}
        className="machine-card__btn"
      >
        {isDisabled ? 'Indisponibil' : 'Vezi Orarul & Rezervă'}
      </button>
    </div>
  );
};

export default MachineCard;
