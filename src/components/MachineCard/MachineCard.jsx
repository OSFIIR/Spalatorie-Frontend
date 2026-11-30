import { useState, useEffect } from "react";
import { format } from "date-fns";
import { useSession } from "@/context/SessionProvider";
import { getBookings } from "@/api/bookingsApi";
import { onBookingsChange } from "@/live/socket";
import { maintenanceApi } from "@/api/maintenanceApi";
import { toApiDate, timeToMinutes } from "@/utils/apiFormat";
import MachineIcon from "@/components/MachineIcon/MachineIcon";
import "./MachineCard.scss";

const MachineCard = ({ machine, onSelect }) => {
  const { activeCamin } = useSession();
  const [bookings, setBookings] = useState([]);
  const [maintenances, setMaintenances] = useState([]);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    if (!activeCamin) return;

    const load = () => {
      getBookings(activeCamin, new Date())
        .then(setBookings)
        .catch((err) => console.error("MachineCard", err));
    };

    load();
    return onBookingsChange(load);
  }, [activeCamin]);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    return maintenanceApi.subscribeMachine(machine.id, setMaintenances);
  }, [machine.id]);

  const today = toApiDate(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  const activeBooking = bookings.find(
    (b) =>
      b.machine === machine.id &&
      b.data === today &&
      (!b.status || b.status === "OK") &&
      timeToMinutes(b.program.startTime) <= nowMin &&
      nowMin < timeToMinutes(b.program.endTime)
  );

  const dayKey = format(now, "yyyy-MM-dd");
  const inMaintenance = maintenances.some((m) => {
    const endDate = m.endDate || m.startDate;
    if (dayKey < m.startDate || dayKey > endDate) return false;
    return nowMin >= m.startMinutes && nowMin < m.endMinutes;
  });

  const isDisabled = machine.enabled === false || inMaintenance;
  const isBusy = !isDisabled && Boolean(activeBooking);
  const minutesLeft = isBusy ? timeToMinutes(activeBooking.program.endTime) - nowMin : 0;

  let statusText = "Disponibil";
  let statusMod = "machine-card__status-value--available";
  if (isDisabled) {
    statusText = "Indisponibil (În mentenanță)";
    statusMod = "machine-card__status-value--disabled";
  } else if (isBusy) {
    statusText = "În utilizare";
    statusMod = "machine-card__status-value--busy";
  }

  return (
    <div className={`machine-card ${machine.enabled === false ? "machine-card--disabled" : ""}`}>
      <div className="machine-card__icon">
        <MachineIcon type={machine.type} size={34} />
      </div>

      <h3 className="machine-card__title">{machine.name}</h3>

      <p className="machine-card__status">
        Status: <span className={`machine-card__status-value ${statusMod}`}>{statusText}</span>
      </p>

      {isBusy && (
        <div className="machine-card__timer">
          <p className="machine-card__timer-label">Timp estimat rămas</p>
          <p className="machine-card__timer-value">{minutesLeft} minute</p>
        </div>
      )}

      <button
        type="button"
        onClick={onSelect}
        disabled={machine.enabled === false}
        className="machine-card__btn"
      >
        {machine.enabled === false ? "Indisponibil" : "Vezi Orarul & Rezervă"}
      </button>
    </div>
  );
};

export default MachineCard;
