import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { format, isSameDay, addDays, subDays, differenceInMinutes } from "date-fns";
import ro from "date-fns/locale/ro";
import { useSession } from "@/context/SessionProvider";
import { getMyBookings, deleteBooking, toBooking } from "@/api/bookingsApi";
import { getCurrentUserId } from "@/context/sessionStore";
import { useBookings } from "@/hooks/useBookings";
import { onLive } from "@/live/socket";
import { userMessage } from "@/api/errors";
import { toast_error, toast_success } from "@/utils/Toasts";
import { useMachines } from "@/hooks/useMachines";
import { formatDuration } from "@/models/settingsModel";
import { formatCountdown } from "@/models/startNowModel";
import { useCountdown } from "@/hooks/useCountdown";
import MachineIcon from "@/components/MachineIcon/MachineIcon";
import SegmentedTabs from "@/components/SegmentedTabs/SegmentedTabs";
import Loading from "@/components/Loading/Loading";
import ConfirmDialog from "@/components/ConfirmDialog/ConfirmDialog";
import "./MyBookings.scss";

const dayLabel = (date, now) => {
  if (isSameDay(date, now)) return "Azi";
  if (isSameDay(date, addDays(now, 1))) return "Mâine";
  if (isSameDay(date, subDays(now, 1))) return "Ieri";
  return format(date, "EEEE, dd MMMM", { locale: ro });
};

const UsageChart = ({ rows }) => {
  const max = Math.max(...rows.map((r) => r.minutes), 1);
  const hasWashers = rows.some((r) => r.type === "washer");
  const hasDryers = rows.some((r) => r.type === "dryer");

  return (
    <div className="my-bookings__chart">
      <div className="my-bookings__chart-header">
        <h3 className="my-bookings__chart-title">Ore folosite per mașină</h3>
        {hasWashers && hasDryers && (
          <div className="my-bookings__chart-legend">
            <span className="my-bookings__chart-legend-item">
              <span className="my-bookings__chart-dot my-bookings__chart-dot--washer" /> Spălat
            </span>
            <span className="my-bookings__chart-legend-item">
              <span className="my-bookings__chart-dot my-bookings__chart-dot--dryer" /> Uscat
            </span>
          </div>
        )}
      </div>

      <ul className="my-bookings__chart-list">
        {rows.map((row) => (
          <li key={row.id}>
            <div className="my-bookings__chart-row-head">
              <span className="my-bookings__chart-row-name">
                <MachineIcon type={row.type} size={18} className="my-bookings__chart-row-icon" />
                {row.name}
              </span>
              <span className="my-bookings__chart-row-val">
                {row.minutes > 0 ? formatDuration(row.minutes) : "0h"}
              </span>
            </div>
            <div className="my-bookings__chart-track">
              <div
                className={`my-bookings__chart-bar my-bookings__chart-bar--${row.type === "dryer" ? "dryer" : "washer"}`}
                style={{ width: `${row.minutes > 0 ? Math.max((row.minutes / max) * 100, 4) : 0}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

const TimeLeft = ({ end }) => {
  const seconds = useCountdown(end);
  return <span className="my-bookings__countdown">{formatCountdown(seconds)}</span>;
};

const StatTile = ({ label, value }) => (
  <div className="my-bookings__stat-tile">
    <p className="my-bookings__stat-label">{label}</p>
    <p className="my-bookings__stat-value">{value}</p>
  </div>
);

const MyBookings = () => {
  const navigate = useNavigate();
  const { activeCamin } = useSession();
  const { machinesById: machines } = useMachines();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("upcoming");
  const [now, setNow] = useState(new Date());
  const [toCancel, setToCancel] = useState(null);
  const [busy, setBusy] = useState(false);
  const { reload: reloadCamin } = useBookings();

  const reload = () => {
    reloadCamin();
    return getMyBookings(activeCamin)
      .then((list) => setBookings((list || []).map(toBooking)))
      .catch((err) => toast_error(userMessage(err)));
  };

  useEffect(() => {
    if (!activeCamin) return;

    const load = () => {
      getMyBookings(activeCamin)
        .then((list) => setBookings((list || []).map(toBooking)))
        .catch((err) => toast_error(userMessage(err)))
        .finally(() => setLoading(false));
    };

    const isMine = (change) =>
      String(change.userId ?? change.programare?.userId) === String(getCurrentUserId());

    load();
    return onLive("programari", (message) => {
      if (!message || message.changes?.some(isMine)) load();
    });
  }, [activeCamin]);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  const handleCancel = async () => {
    setBusy(true);
    try {
      await deleteBooking(toCancel.id);
      toast_success("Rezervarea a fost anulată.");
      setToCancel(null);
    } catch (err) {
      toast_error(userMessage(err));
    }
    await reload();
    setBusy(false);
  };

  if (loading) return <Loading />;

  const sorted = [...bookings].sort((a, b) => b.start - a.start);

  const groups = [];
  sorted.forEach((b) => {
    const last = groups[groups.length - 1];
    if (last && isSameDay(last.date, b.start)) last.items.push(b);
    else groups.push({ date: b.start, items: [b] });
  });

  const minutesById = {};
  let sessions = 0;
  bookings.forEach((b) => {
    if (b.status === "cancelled" || b.start >= now) return;
    const end = b.end < now ? b.end : now;
    const minutes = Math.round((end - b.start) / 60000);
    if (minutes <= 0) return;
    minutesById[b.machineId] = (minutesById[b.machineId] || 0) + minutes;
    sessions += 1;
  });

  const ids = new Set([...Object.keys(machines), ...Object.keys(minutesById)]);
  const rows = [...ids]
    .map((id) => ({
      id,
      name: machines[id]?.name ?? "Mașină ștearsă",
      type: machines[id]?.type ?? null,
      minutes: minutesById[id] || 0,
    }))
    .sort((a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name, "ro"));

  const totalMinutes = rows.reduce((sum, r) => sum + r.minutes, 0);
  const top = rows[0]?.minutes > 0 ? rows[0] : null;

  const renderCard = (b) => {
    const machine = machines[b.machineId];
    const isCancelled = b.status === "cancelled";
    const isPast = !isCancelled && b.end <= now;
    const inProgress = !isCancelled && b.start <= now && b.end > now;
    const minutesToStart = differenceInMinutes(b.start, now);

    let status = null;
    if (isCancelled) status = { text: "Programare anulată", mod: "cancelled" };
    else if (isPast) status = { text: "Finalizată", mod: "done" };
    else if (inProgress) {
      status = { text: <>În desfășurare · încă <TimeLeft end={b.end} /></>, mod: "active" };
    } else if (minutesToStart < 24 * 60) {
      status = { text: `Începe în ${formatDuration(Math.max(minutesToStart, 1))}`, mod: "soon" };
    }

    let cardMod = "";
    if (isCancelled) cardMod = "my-bookings__card--cancelled";
    else if (isPast) cardMod = "my-bookings__card--past";

    return (
      <li key={b.id} className={`my-bookings__card ${cardMod}`}>
        <div className="my-bookings__card-top">
          <div className="my-bookings__card-icon">
            <MachineIcon type={machine?.type} size={26} />
          </div>
          <div className="my-bookings__card-info">
            <h3 className="my-bookings__card-name">{machine?.name ?? "Mașină ștearsă"}</h3>
            <p className="my-bookings__card-time">
              <span className="my-bookings__card-hours">
                {format(b.start, "HH:mm")} - {format(b.end, "HH:mm")}
              </span>
              <span> · {formatDuration(differenceInMinutes(b.end, b.start))}</span>
            </p>
          </div>
        </div>

        {status && (
          <p className={`my-bookings__card-status my-bookings__card-status--${status.mod}`}>
            {status.text}
          </p>
        )}

        {isCancelled && (
          <div className="my-bookings__card-reason">
            <span className="my-bookings__card-reason-label">Motiv anulare:</span>{" "}
            <span className="my-bookings__card-reason-text">{b.cancelReason || "Nespecificat"}</span>
          </div>
        )}

        {!isCancelled && b.start > now && (
          <button
            type="button"
            onClick={() => setToCancel(b)}
            className="my-bookings__card-btn my-bookings__card-btn--cancel"
          >
            Anulează rezervarea
          </button>
        )}
      </li>
    );
  };

  const emptyState = (text) => (
    <div className="my-bookings__empty">
      <p className="my-bookings__empty-text">{text}</p>
      <button type="button" onClick={() => navigate("/")} className="my-bookings__empty-btn">
        Rezervă o mașină
      </button>
    </div>
  );

  return (
    <div className="my-bookings">
      <h2 className="my-bookings__title">Rezervările mele</h2>

      <SegmentedTabs
        label="Rezervări și statistici"
        value={tab}
        onChange={setTab}
        options={[
          { value: "upcoming", label: "Programări", badge: sorted.length },
          { value: "stats", label: "Statistici" },
        ]}
      />

      {tab === "upcoming" &&
        (groups.length === 0
          ? emptyState("Nu ai nicio rezervare înregistrată.")
          : groups.map((group) => (
              <section key={group.date.toDateString()}>
                <h3 className="my-bookings__day-heading">
                  {dayLabel(group.date, now)}
                  <span className="my-bookings__day-date"> · {format(group.date, "dd MMM", { locale: ro })}</span>
                </h3>
                <ul className="my-bookings__list">{group.items.map(renderCard)}</ul>
              </section>
            )))}

      {tab === "stats" &&
        (totalMinutes === 0 ? (
          emptyState("Statisticile apar după prima ta utilizare a unei mașini.")
        ) : (
          <>
            <div className="my-bookings__stats-grid">
              <StatTile label="Timp total folosit" value={formatDuration(totalMinutes)} />
              <StatTile label="Rezervări folosite" value={sessions} />
            </div>
            <UsageChart rows={rows} />
            {top && (
              <p className="my-bookings__top-machine">
                Cea mai folosită: <span className="my-bookings__top-machine-name">{top.name}</span>
              </p>
            )}
          </>
        ))}

      {toCancel && (
        <ConfirmDialog
          title="Anulezi rezervarea?"
          text="Intervalul devine liber pentru ceilalți."
          confirmLabel="Da, anulează"
          cancelLabel="Păstrează"
          danger
          busy={busy}
          onConfirm={handleCancel}
          onClose={() => setToCancel(null)}
        >
          {machines[toCancel.machineId]?.name ?? "Mașină ștearsă"} ·{" "}
          {format(toCancel.start, "dd MMM", { locale: ro })}, {format(toCancel.start, "HH:mm")} -{" "}
          {format(toCancel.end, "HH:mm")}
        </ConfirmDialog>
      )}
    </div>
  );
};

export default MyBookings;
