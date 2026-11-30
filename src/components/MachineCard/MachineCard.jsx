import { useState, useEffect } from "react";
import { format, isSameDay } from "date-fns";
import { useSession } from "@/context/SessionProvider";
import { getBookings, toBooking } from "@/api/bookingsApi";
import { maintenanceApi } from "@/api/maintenanceApi";
import { onLive } from "@/live/socket";
import { useCountdown } from "@/hooks/useCountdown";
import { availableDurations, formatCountdown } from "@/models/startNowModel";
import MachineIcon from "@/components/MachineIcon/MachineIcon";
import StartNowDialog from "@/components/StartNowDialog/StartNowDialog";
import "./MachineCard.scss";

const MachineCard = ({ machine, onSelect, firstCome = false, settings = null }) => {
  const { activeCamin, isApproved } = useSession();
  const [bookings, setBookings] = useState([]);
  const [maintenances, setMaintenances] = useState([]);
  const [now, setNow] = useState(new Date());
  const [startOpen, setStartOpen] = useState(false);

  useEffect(() => {
    if (!activeCamin) return;

    const load = () => {
      getBookings(activeCamin, new Date())
        .then((list) => setBookings((list || []).map(toBooking)))
        .catch((err) => console.error("MachineCard", err));
    };

    load();
    return onLive("programari", load);
  }, [activeCamin]);

  useEffect(() => {
    if (!activeCamin) return;

    const load = () => {
      maintenanceApi
        .getForMachine(activeCamin, machine.id)
        .then(setMaintenances)
        .catch((err) => console.error("MachineCard", err));
    };

    load();
    return onLive("mentenante", load);
  }, [activeCamin, machine.id]);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  const mine = bookings.filter((b) => b.machineId === machine.id && b.status === "active");
  const activeBooking = mine.find((b) => b.start <= now && now < b.end);
  const nextBooking = mine
    .filter((b) => b.start > now && isSameDay(b.start, now))
    .sort((a, b) => a.start - b.start)[0];

  const busyUntil = activeBooking ? activeBooking.end : null;
  const secondsLeft = useCountdown(busyUntil);

  const dayKey = format(now, "yyyy-MM-dd");
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const inMaintenance = maintenances.some((m) => {
    const endDate = m.endDate || m.startDate;
    if (dayKey < m.startDate || dayKey > endDate) return false;
    return nowMin >= m.startMinutes && nowMin < m.endMinutes;
  });

  const isDisabled = machine.enabled === false || inMaintenance;
  const isBusy = !isDisabled && Boolean(activeBooking) && secondsLeft > 0;

  let statusText = "Disponibil";
  let statusMod = "machine-card__status-value--available";
  if (isDisabled) {
    statusText = "Indisponibil (În mentenanță)";
    statusMod = "machine-card__status-value--disabled";
  } else if (isBusy) {
    statusText = "În utilizare";
    statusMod = "machine-card__status-value--busy";
  }

  const nextStart = nextBooking ? nextBooking.start.getHours() * 60 + nextBooking.start.getMinutes() : null;
  const durations = firstCome && settings ? availableDurations(now, settings, nextStart) : [];
  const canStart = firstCome && !isDisabled && !isBusy && isApproved && durations.length > 0;

  let hint = null;
  if (firstCome && !isDisabled) {
    if (isBusy) hint = `Se eliberează la ${format(busyUntil, "HH:mm")}.`;
    else if (!isApproved) hint = "Poți porni uscătorul după ce contul tău e aprobat.";
    else if (durations.length === 0) hint = "Spălătoria e închisă acum sau uscătorul e rezervat în curând.";
    else hint = "Primul venit, primul servit: uscătorul nu se rezervă din timp.";
  }

  let buttonText = "Vezi Orarul & Rezervă";
  if (isDisabled) buttonText = "Indisponibil";
  else if (firstCome) buttonText = isBusy ? "Ocupat" : "Pornește acum";

  const handleClick = () => {
    if (firstCome) setStartOpen(true);
    else onSelect();
  };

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
          <p className="machine-card__timer-label">Timp rămas</p>
          <p className="machine-card__timer-value">{formatCountdown(secondsLeft)}</p>
        </div>
      )}

      <button
        type="button"
        onClick={handleClick}
        disabled={firstCome ? !canStart : machine.enabled === false}
        className="machine-card__btn"
      >
        {buttonText}
      </button>

      {hint && <p className="machine-card__hint">{hint}</p>}

      {startOpen && (
        <StartNowDialog machine={machine} durations={durations} onClose={() => setStartOpen(false)} />
      )}
    </div>
  );
};

export default MachineCard;
