import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FiArrowRight } from "react-icons/fi";
import { useSession } from "@/context/SessionProvider";
import { createBooking } from "@/api/bookingsApi";
import { userMessage } from "@/api/errors";
import { useBookings } from "@/hooks/useBookings";
import { toast_error, toast_success } from "@/utils/Toasts";
import { formatClock, formatDuration } from "@/models/settingsModel";
import { START_NOW_DURATIONS, currentSlotStart, startNowRange } from "@/models/startNowModel";
import MachineIcon from "@/components/MachineIcon/MachineIcon";
import "./StartNowDialog.scss";

const StartNowDialog = ({ machine, durations, onClose }) => {
  const { user, activeCamin } = useSession();
  const { reload } = useBookings();
  const [duration, setDuration] = useState(durations.includes(60) ? 60 : durations[0] || 0);
  const [busy, setBusy] = useState(false);

  const start = currentSlotStart(new Date());

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const handleStart = async () => {
    setBusy(true);
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }

    try {
      await createBooking(activeCamin, machine.id, startNowRange(new Date(), duration));
      reload();
      toast_success(`${machine.name} a pornit.`);
      onClose();
    } catch (err) {
      toast_error(userMessage(err));
      setBusy(false);
    }
  };

  return createPortal(
    <div className="start-now" onClick={() => !busy && onClose()}>
      <div role="dialog" aria-modal="true" className="start-now__panel" onClick={(e) => e.stopPropagation()}>
        <div className="start-now__head">
          <span className="start-now__icon">
            <MachineIcon type="dryer" size={26} />
          </span>
          <div>
            <h3 className="start-now__title">Pornește {machine.name}</h3>
            <p className="start-now__user">
              {user?.name}
              {user?.room && ` · cam. ${user.room}`}
            </p>
          </div>
        </div>

        <p className="start-now__label">Cât timp?</p>
        <div className="start-now__durations">
          {START_NOW_DURATIONS.map((d) => (
            <button
              key={d}
              type="button"
              disabled={busy || !durations.includes(d)}
              onClick={() => setDuration(d)}
              className={`start-now__duration ${d === duration ? "start-now__duration--active" : ""}`}
            >
              {formatDuration(d)}
            </button>
          ))}
        </div>

        <div className="start-now__time">
          <div>
            <span className="start-now__time-label">Start</span>
            <strong>{formatClock(start)}</strong>
          </div>
          <FiArrowRight size={20} className="start-now__time-arrow" />
          <div>
            <span className="start-now__time-label">Final</span>
            <strong>{formatClock(start + duration)}</strong>
          </div>
        </div>

        <p className="start-now__hint">Uscătorul se eliberează singur la final.</p>

        <div className="start-now__actions">
          <button type="button" disabled={busy} onClick={onClose} className="start-now__button start-now__button--ghost">
            Renunță
          </button>
          <button
            type="button"
            disabled={busy || !duration}
            onClick={handleStart}
            className="start-now__button start-now__button--primary"
          >
            {busy ? "Se pornește..." : "Pornește acum"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default StartNowDialog;
