import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useParams, useLocation, useNavigate, Navigate } from "react-router-dom";
import { FiArrowLeft, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { format, addDays, subDays, isSameDay, differenceInCalendarDays } from "date-fns";
import ro from "date-fns/locale/ro";
import { useSession } from "@/context/SessionProvider";
import { createBooking, deleteBooking } from "@/api/bookingsApi";
import { holdsApi, applyHoldChange, holdsForMachine } from "@/api/holdsApi";
import { maintenanceApi, applyMaintenanceChange } from "@/api/maintenanceApi";
import { useBookings } from "@/hooks/useBookings";
import { popupApi } from "@/api/popupApi";
import { onLive } from "@/live/socket";
import { userMessage } from "@/api/errors";
import { toast_error, toast_warn } from "@/utils/Toasts";
import { useSettings } from "@/hooks/useSettings";
import { useMachines } from "@/hooks/useMachines";
import { DRYER_STYLES, SLOT_MINUTES, formatDuration } from "@/models/settingsModel";
import BookingOwnerDialog from "@/components/BookingOwnerDialog/BookingOwnerDialog";
import PopupModal from "@/components/PopupModal/PopupModal";
import MachineIcon from "@/components/MachineIcon/MachineIcon";
import Loading from "@/components/Loading/Loading";
import ConfirmDialog from "@/components/ConfirmDialog/ConfirmDialog";
import "./MachineSchedule.scss";

const ROW_HEIGHT = 48;
const HOLD_REFRESH_MS = 20000;

const CELL_LABELS = {
  free: "Disponibil",
  busy: "Ocupat",
  mine: "Rezervarea mea",
  selected: "✓ Selectat",
  past: "Trecut",
  maintenance: "Mentenanță",
  held: "Rezervat de altcineva",
};

const MachineSchedule = () => {
  const { machineId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { activeCamin, isApproved } = useSession();
  const { machinesById, loading: machinesLoading } = useMachines();
  const { openMinutes, closeMinutes, blockPastSlots, maxSlots, maxAdvanceDays, dryerStyle, loading: settingsLoading } =
    useSettings();

  const { bookings, reload } = useBookings();
  const [maintenances, setMaintenances] = useState([]);
  const [allHolds, setAllHolds] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [now, setNow] = useState(new Date());
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [toCancel, setToCancel] = useState(null);
  const [owner, setOwner] = useState(null);
  const [saving, setSaving] = useState(false);
  const [popup, setPopup] = useState(null);
  const bodyRef = useRef(null);

  const machine = machinesById[machineId] || location.state?.machine || null;
  const dayKey = format(currentDate, "yyyy-MM-dd");
  const isDryer = machine?.type === "dryer";

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!activeCamin || !machine?.id) return;

    const id = machine.id;
    const load = () => {
      maintenanceApi.getForMachine(activeCamin, id).then(setMaintenances).catch(() => {});
    };

    load();
    return onLive("mentenante", (message) => {
      if (message) setMaintenances((list) => applyMaintenanceChange(list, message, id));
      else load();
    });
  }, [activeCamin, machine?.id]);

  useEffect(() => {
    if (!activeCamin) return;

    const load = () => {
      holdsApi.getAll(activeCamin).then(setAllHolds).catch(() => {});
    };

    load();
    return onLive("holds", (hold) => {
      if (hold) setAllHolds((list) => applyHoldChange(list, hold));
      else load();
    });
  }, [activeCamin]);

  const holds = machine ? holdsForMachine(allHolds, machine.id, new Date(`${dayKey}T00:00:00`)) : [];

  const events = bookings.filter(
    (b) => b.machineId === machine?.id && b.status === "active" && isSameDay(b.start, currentDate)
  );

  const slots = [];
  for (let min = openMinutes; min < closeMinutes; min += SLOT_MINUTES) {
    const start = new Date(`${dayKey}T00:00:00`);
    start.setMinutes(min);
    const end = new Date(start.getTime() + SLOT_MINUTES * 60000);
    slots.push({ key: start.getTime(), start, end, startMin: min, endMin: min + SLOT_MINUTES });
  }

  const slotState = (slot) => {
    const event = events.find((e) => slot.start < e.end && slot.end > e.start);
    if (event) return { status: event.mine ? "mine" : "busy", event };

    const inMaintenance = maintenances.some((m) => {
      const endDate = m.endDate || m.startDate;
      if (dayKey < m.startDate || dayKey > endDate) return false;
      return slot.startMin < m.endMinutes && slot.endMin > m.startMinutes;
    });
    if (inMaintenance) return { status: "maintenance" };

    if (blockPastSlots && slot.end <= now) return { status: "past" };

    const hold = holds.find((h) => slot.start < h.end && slot.end > h.start);
    if (hold) return { status: "held", hold };

    return { status: "free" };
  };
  const states = slots.map(slotState);

  let usedToday = 0;
  if (!isDryer) {
    bookings.forEach((b) => {
      if (!b.mine || b.status !== "active" || !isSameDay(b.start, currentDate)) return;
      if (!b.machineId.startsWith("M")) return;
      usedToday += Math.round((b.end - b.start) / (SLOT_MINUTES * 60000));
    });
  }
  const remaining = isDryer ? Infinity : Math.max(0, maxSlots - usedToday);
  const limitText = `${maxSlots} ${maxSlots === 1 ? "interval" : "intervale"} (${formatDuration(maxSlots * SLOT_MINUTES)})`;
  const limitMessage =
    usedToday > 0
      ? `Poți rezerva cel mult ${limitText} pe zi. Ai deja ${usedToday} ${usedToday === 1 ? "interval rezervat" : "intervale rezervate"} în această zi.`
      : `Poți rezerva cel mult ${limitText} pe zi.`;

  const selectedSlots = slots
    .filter((slot, i) => states[i].status === "free" && selectedKeys.includes(slot.key))
    .slice(0, remaining);

  const selectedRanges = [];
  selectedSlots.forEach((slot) => {
    const last = selectedRanges[selectedRanges.length - 1];
    if (last && last.end.getTime() === slot.start.getTime()) last.end = slot.end;
    else selectedRanges.push({ start: slot.start, end: slot.end });
  });

  const holdKey = selectedRanges.map((r) => `${r.start.getTime()}-${r.end.getTime()}`).join("|");

  useEffect(() => {
    if (!isApproved || !machine?.id) return;
    const day = new Date(`${dayKey}T00:00:00`);
    const ranges = holdKey
      ? holdKey.split("|").map((part) => {
          const [start, end] = part.split("-").map(Number);
          return { start: new Date(start), end: new Date(end) };
        })
      : [];

    const sendHold = () =>
      holdsApi
        .set(machine.id, day, ranges)
        .then((kept) => {
          if (ranges.length > 0 && kept === false) {
            setSelectedKeys([]);
            toast_warn("Selecția a expirat. Alege din nou intervalele dacă vrei să rezervi.");
          }
        })
        .catch(() => {});

    const debounce = setTimeout(sendHold, 300);
    const refresh = holdKey ? setInterval(sendHold, HOLD_REFRESH_MS) : null;
    return () => {
      clearTimeout(debounce);
      if (refresh) clearInterval(refresh);
    };
  }, [holdKey, machine?.id, dayKey, isApproved]);

  useEffect(() => {
    if (!isApproved || !machine?.id) return;
    const id = machine.id;
    const day = new Date(`${dayKey}T00:00:00`);
    const onPageHide = () => holdsApi.releaseOnUnload(id, day);

    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      holdsApi.set(id, day, []).catch(() => {});
    };
  }, [machine?.id, dayKey, isApproved]);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const today = new Date();
    if (dayKey !== format(today, "yyyy-MM-dd")) {
      body.scrollTop = 0;
      return;
    }
    const nowMin = today.getHours() * 60 + today.getMinutes();
    const index = Math.max(0, Math.floor((nowMin - openMinutes) / SLOT_MINUTES));
    body.scrollTop = index * ROW_HEIGHT;
  }, [dayKey, openMinutes, machine?.id]);

  const handleSlotClick = (slot, state) => {
    if (state.status === "busy") {
      setOwner(state.event);
      return;
    }
    if (state.status === "mine") {
      setToCancel(state.event);
      return;
    }
    if (state.status !== "free") return;

    if (!isApproved) {
      toast_warn("Contul tău nu este aprobat încă. Vei putea rezerva după ce un administrator îl aprobă.");
      return;
    }
    if (selectedKeys.includes(slot.key)) {
      setSelectedKeys(selectedKeys.filter((k) => k !== slot.key));
      return;
    }
    if (selectedSlots.length >= remaining) {
      toast_warn(`Ai atins limita de ${limitText} pe zi.`);
      return;
    }
    setSelectedKeys([...selectedKeys, slot.key]);
  };

  const handleBook = async () => {
    setSaving(true);
    try {
      for (const range of selectedRanges) {
        await createBooking(activeCamin, machine.id, range);
      }
      setSelectedKeys([]);
      const next = await popupApi.next();
      if (next) setPopup(next);
    } catch (err) {
      toast_error(userMessage(err));
    }
    await reload();
    setSaving(false);
  };

  const handleCancel = async () => {
    const booking = toCancel;
    setToCancel(null);
    try {
      await deleteBooking(booking.id);
    } catch (err) {
      toast_error(userMessage(err));
    }
    reload();
  };

  const changeDay = (date) => {
    setCurrentDate(date);
    setSelectedKeys([]);
  };
  const canGoNext = differenceInCalendarDays(currentDate, now) < maxAdvanceDays;

  if (!machine) {
    return machinesLoading ? <Loading /> : <Navigate to="/" replace />;
  }
  if (isDryer && !settingsLoading && dryerStyle === DRYER_STYLES.FIRST_COME) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="mc-root">
      <div className="mc-top">
        <button className="mc-back" onClick={() => navigate("/")} aria-label="Înapoi">
          <FiArrowLeft size={18} />
          <span className="mc-back-label">Înapoi</span>
        </button>
        <h2 className="mc-title">
          {machine.name}
          <MachineIcon type={machine.type} size={24} className="mc-title-icon" />
        </h2>
      </div>

      <div className="mc-daynav">
        <button className="mc-daynav-btn" onClick={() => changeDay(subDays(currentDate, 1))} aria-label="Ziua anterioară">
          <FiChevronLeft size={24} />
        </button>

        <div className="mc-daynav-label">
          <span className="mc-daynav-day">{format(currentDate, "EEEE", { locale: ro })}</span>
          <span className="mc-daynav-date">{format(currentDate, "dd MMMM", { locale: ro })}</span>
        </div>

        <button
          className="mc-daynav-btn"
          onClick={() => changeDay(addDays(currentDate, 1))}
          disabled={!canGoNext}
          aria-label="Ziua următoare"
          title={canGoNext ? undefined : `Poți programa cu cel mult ${maxAdvanceDays} zile în avans`}
        >
          <FiChevronRight size={24} />
        </button>
      </div>

      <div className="mc-today-wrap">
        {!isSameDay(currentDate, now) && (
          <button className="mc-today" onClick={() => changeDay(new Date())}>
            Revino la ziua de azi
          </button>
        )}
      </div>

      <div className="mc-table">
        <div className="mc-head">
          <div>Interval orar</div>
          <div className="mc-head-machine">{machine.name}</div>
        </div>

        <div ref={bodyRef} className={`mc-body ${selectedSlots.length > 0 ? "mc-body--padded" : ""}`}>
          {slots.map((slot, i) => {
            const state = states[i];
            const isSelected = state.status === "free" && selectedKeys.includes(slot.key);
            const styleKey = isSelected ? "selected" : state.status;
            const disabled = ["past", "maintenance", "held"].includes(state.status);
            const label =
              state.status === "held" && state.hold.name ? `Rezervat de ${state.hold.name}` : CELL_LABELS[styleKey];

            return (
              <div key={slot.key} className="mc-row">
                <div className="mc-time">
                  {format(slot.start, "HH:mm")} - {format(slot.end, "HH:mm")}
                </div>
                <button
                  type="button"
                  className={`mc-cell mc-cell--${styleKey}`}
                  disabled={disabled}
                  onClick={() => handleSlotClick(slot, state)}
                >
                  {label}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {selectedSlots.length > 0 &&
        createPortal(
          <div className="mc-panel-wrap">
            <div className="mc-panel">
              <div className="mc-panel-top">
                <div>
                  <p className="mc-panel-sub">Rezervare nouă, {format(currentDate, "EEEE, dd MMM", { locale: ro })}</p>
                  {selectedRanges.map((range) => (
                    <p key={range.start.getTime()} className="mc-panel-range">
                      {format(range.start, "HH:mm")} - {format(range.end, "HH:mm")}
                    </p>
                  ))}
                </div>
                <span className="mc-badge">{formatDuration(selectedSlots.length * SLOT_MINUTES)}</span>
              </div>

              {selectedSlots.length >= remaining && <p className="mc-warn">{limitMessage}</p>}

              <div className="mc-actions">
                <button className="mc-btn mc-btn--ghost" onClick={() => setSelectedKeys([])} disabled={saving}>
                  Anulează
                </button>
                <button className="mc-btn mc-btn--primary" onClick={handleBook} disabled={saving}>
                  {saving ? "Se salvează..." : "Confirmă rezervarea"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {owner && <BookingOwnerDialog booking={owner} machineName={machine.name} onClose={() => setOwner(null)} />}

      {popup && <PopupModal html={popup.html} title={popup.title} onClose={() => setPopup(null)} />}

      {toCancel && (
        <ConfirmDialog
          title="Anulezi rezervarea?"
          text="Intervalul devine liber pentru ceilalți."
          confirmLabel="Da, anulează"
          cancelLabel="Păstrează"
          danger
          onConfirm={handleCancel}
          onClose={() => setToCancel(null)}
        >
          {format(toCancel.start, "EEEE, dd MMM", { locale: ro })}, {format(toCancel.start, "HH:mm")} -{" "}
          {format(toCancel.end, "HH:mm")}
        </ConfirmDialog>
      )}
    </div>
  );
};

export default MachineSchedule;
