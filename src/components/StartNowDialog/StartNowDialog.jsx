import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useSession } from "@/context/SessionProvider";
import { createBooking } from "@/api/bookingsApi";
import { useBookings } from "@/hooks/useBookings";
import { userMessage } from "@/api/errors";
import { toast_error, toast_success } from "@/utils/Toasts";
import { formatClock, formatDuration } from "@/models/settingsModel";
import { currentSlotStart, startNowRange } from "@/models/startNowModel";
import "./StartNowDialog.scss";

const StartNowDialog = ({ machine, durations, onClose }) => {
  const { user, activeCamin } = useSession();
  const { reload } = useBookings();
  const [duration, setDuration] = useState(durations.includes(60) ? 60 : durations[0] || 0);
  const [busy, setBusy] = useState(false);

  const start = currentSlotStart(new Date());
  const canStart = durations.includes(duration);
  const hours = Math.floor(duration / 60);
  const minutes = duration % 60;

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

  let hint = `Durata selectată: ${formatDuration(duration)}. Uscătorul se eliberează automat la final.`;
  if (duration === 0) hint = "Durata trebuie să fie mai mare de 0 minute.";
  else if (!canStart) hint = "Alege o durată disponibilă pentru acest uscător.";

  return createPortal(
    <div className="start-now" onClick={() => !busy && onClose()}>
      <div role="dialog" aria-modal="true" className="start-now__panel" onClick={(e) => e.stopPropagation()}>
        <h3 className="start-now__title">Rezervarea uscătorului</h3>

        <div className="start-now__cards">
          <section className="start-now__card start-now__card--user">
            <h4>Utilizator</h4>
            <strong>{user?.name || "Utilizator"}</strong>
            {user?.room && <strong>(cam. {user.room})</strong>}
            {user?.phone && <strong>{user.phone}</strong>}
          </section>

          <section className="start-now__card">
            <h4>{machine.name}</h4>
            <p>Echipament selectat</p>
          </section>

          <section className="start-now__card start-now__card--duration">
            <h4>Durata</h4>
            <div className="start-now__duration-fields">
              <label>
                <input
                  type="number"
                  min="0"
                  max="2"
                  value={hours}
                  disabled={busy}
                  onChange={(e) => setDuration(Number(e.target.value) * 60 + minutes)}
                />
                <span>h</span>
              </label>
              <label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  step="30"
                  value={minutes}
                  disabled={busy}
                  onChange={(e) => setDuration(hours * 60 + Number(e.target.value))}
                />
                <span>m</span>
              </label>
            </div>
          </section>

          <section className="start-now__card">
            <h4>{formatClock(start)}</h4>
            <p>Start</p>
          </section>

          <section className="start-now__card">
            <h4>{canStart ? formatClock(start + duration) : "--"}</h4>
            <p>Final estimat</p>
          </section>
        </div>

        <p className="start-now__hint">{hint}</p>

        <div className="start-now__actions">
          <button type="button" disabled={busy} onClick={onClose} className="start-now__button start-now__button--ghost">
            Renunță
          </button>
          <button
            type="button"
            disabled={busy || !canStart}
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
