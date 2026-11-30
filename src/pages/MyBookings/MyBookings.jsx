/**
 * @fileoverview „Rezervările mele” (`/rezervari`): rezervările userului, grupate pe zile, plus statistici.
 *
 * CE AFIȘEAZĂ
 * - tab-ul „Programări”: rezervările, cele mai noi primele, grupate pe zile („Azi”, „Mâine”, „Ieri”...).
 *   Fiecare card arată mașina, ora, statusul (în desfășurare, începe în X, finalizată, anulată + motiv)
 *   și butonul de anulare;
 * - tab-ul „Statistici”: câte ore ai folosit fiecare mașină, ca grafic cu bare.
 *
 * DATELE
 * O singură abonare, `bookingsApi.subscribeMyBookings`. Serverul știe cine ești din cookie, nu-i trimitem
 * noi id-ul. Lista se actualizează live: dacă un admin îți anulează o rezervare, cardul devine „anulată”.
 *
 * `now` e în state și se actualizează în fiecare minut, ca „Începe în 15min” să scadă singur. Rezervarea în
 * desfășurare arată timpul rămas ca ceas (`LiveRemaining`), actualizat în fiecare secundă.
 */
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { features } from '@/config/features';
import { bookingsApi } from '@/api/bookingsApi';
import { userMessage } from '@/api/errors';
import { logError } from '@/utils/logger';
import { format, isSameDay, addDays, subDays, differenceInMinutes } from 'date-fns';
import ro from 'date-fns/locale/ro';
import MachineIcon from '@/components/MachineIcon/MachineIcon';
import SegmentedTabs from '@/components/SegmentedTabs/SegmentedTabs';
import Loading from '@/components/Loading/Loading';
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog';
import { useMachines } from '@/hooks/useMachines';
import { formatDuration } from '@/models/settingsModel';
import { formatCountdown } from '@/models/startNowModel';
import { useCountdown } from '@/hooks/useCountdown';
import './MyBookings.scss';

/**
 * Timpul rămas dintr-o rezervare în desfășurare, ca ceas care scade la fiecare secundă (`47:05`).
 *
 * E o componentă separată ca doar ea să se redeseneze în fiecare secundă, nu toată pagina.
 *
 * @param {{ end: Date }} props
 */
const LiveRemaining = ({ end }) => {
  const seconds = useCountdown(end);
  return <span className="my-bookings__countdown">{formatCountdown(seconds)}</span>;
};

/**
 * Eticheta unei zile în listă.
 *
 * @param {Date} date
 * @param {Date} now
 * @returns {string} „Azi”, „Mâine”, „Ieri” sau data completă („vineri, 21 noiembrie”).
 */
const dayLabel = (date, now) => {
  if (isSameDay(date, now)) return 'Azi';
  if (isSameDay(date, addDays(now, 1))) return 'Mâine';
  if (isSameDay(date, subDays(now, 1))) return 'Ieri';
  return format(date, 'EEEE, dd MMMM', { locale: ro });
};

/** Textele ferestrei de confirmare, pentru fiecare acțiune (anulare sau eliberare). */
const CONFIRM_COPY = {
  cancel: {
    title: 'Anulezi rezervarea?',
    text: 'Intervalul devine liber pentru ceilalți.',
    confirm: 'Da, anulează',
    cancel: 'Păstrează',
    danger: true,
  },
  release: {
    title: 'Eliberezi mașina acum?',
    text: 'Rezervarea se încheie imediat, iar mașina devine disponibilă.',
    confirm: 'Da, eliberează',
    cancel: 'Nu încă',
    danger: false,
  },
};

/**
 * Graficul „Ore folosite per mașină”: câte o bară orizontală, proporțională cu mașina cea mai folosită.
 *
 * @param {{ rows: Array<{ id: string, name: string, type: 'washer' | 'dryer' | null, minutes: number }> }} props
 */
const UsageChart = ({ rows }) => {
  const [mounted, setMounted] = useState(false);

  /* Barele pornesc de la 0 și cresc animat: la prima randare lățimea e 0, apoi la următorul cadru o setăm. */
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const maxMinutes = Math.max(...rows.map((r) => r.minutes), 1);
  const hasWashers = rows.some((r) => r.type === 'washer');
  const hasDryers = rows.some((r) => r.type === 'dryer');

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
        {rows.map((row) => {
          const pct = (row.minutes / maxMinutes) * 100;
          const width = row.minutes > 0 ? Math.max(pct, 4) : 0;

          return (
            <li key={row.id}>
              <div className="my-bookings__chart-row-head">
                <span className="my-bookings__chart-row-name">
                  <MachineIcon type={row.type} size={18} className="my-bookings__chart-row-icon" />
                  {row.name}
                </span>
                <span className="my-bookings__chart-row-val">
                  {row.minutes > 0 ? formatDuration(row.minutes) : '0h'}
                </span>
              </div>

              <div className="my-bookings__chart-track" aria-hidden="true">
                <div
                  className={`my-bookings__chart-bar ${
                    row.type === 'dryer' ? 'my-bookings__chart-bar--dryer' : 'my-bookings__chart-bar--washer'
                  }`}
                  style={{ width: mounted ? `${width}%` : '0%' }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

/**
 * O „cutie” cu o statistică (ex. „Total ore: 6h”).
 *
 * @param {{ label: string, value: import('react').ReactNode }} props
 */
const StatTile = ({ label, value }) => (
  <div className="my-bookings__stat-tile">
    <p className="my-bookings__stat-label">{label}</p>
    <p className="my-bookings__stat-value">{value}</p>
  </div>
);

/**
 * @returns {import('react').JSX.Element}
 */
const MyBookings = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);

  const handleGoToMachines = () => navigate('/');
  const { machinesById: machines } = useMachines();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('upcoming');
  const [now, setNow] = useState(new Date());
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const unsub = bookingsApi.subscribeMyBookings(
      (list) => {
        setBookings(list);
        setLoading(false);
      },
      (error) => {
        logError('my-bookings', error);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  /** Rezervările ordonate descrescător după început (cele mai noi sus). */
  const sortedBookings = useMemo(
    () => [...bookings].sort((a, b) => b.start - a.start),
    [bookings]
  );

  /** Rezervările grupate pe zile: `[{ date, items: [...] }]`. Lista e deja sortată, deci grupăm vecinii. */
  const bookingsByDay = useMemo(() => {
    const groups = [];
    sortedBookings.forEach((b) => {
      const last = groups[groups.length - 1];
      if (last && isSameDay(last.date, b.start)) last.items.push(b);
      else groups.push({ date: b.start, items: [b] });
    });
    return groups;
  }, [sortedBookings]);

  /**
   * Statisticile: minute folosite pe fiecare mașină, total și număr de sesiuni.
   * Numărăm doar timpul deja trecut din rezervări (nu cele anulate sau viitoare).
   */
  const stats = useMemo(() => {
    const minutesById = {};
    let sessions = 0;

    bookings.forEach((b) => {
      if (b.status === 'cancelled' || b.start >= now) return;
      const usedEnd = b.end < now ? b.end : now;
      const minutes = Math.round((usedEnd - b.start) / 60000);
      if (minutes <= 0) return;
      minutesById[b.machineId] = (minutesById[b.machineId] || 0) + minutes;
      sessions += 1;
    });

    /* Toate mașinile existente (și cele cu 0 ore), plus cele șterse între timp, care au încă ore. */
    const ids = new Set([...Object.keys(machines), ...Object.keys(minutesById)]);
    const rows = [...ids]
      .map((id) => ({
        id,
        name: machines[id]?.name ?? 'Mașină ștearsă',
        type: machines[id]?.type ?? null,
        minutes: minutesById[id] || 0,
      }))
      .sort((a, b) => b.minutes - a.minutes || a.name.localeCompare(b.name, 'ro'));

    const totalMinutes = rows.reduce((sum, r) => sum + r.minutes, 0);
    return { rows, totalMinutes, sessions, top: rows[0]?.minutes > 0 ? rows[0] : null };
  }, [bookings, machines, now]);

  /** Execută acțiunea confirmată (anulare sau eliberare) pentru rezervarea din `pending`. */
  const runAction = async () => {
    if (!pending || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      if (pending.kind === 'release') {
        await bookingsApi.release(pending.booking.id);
      } else {
        await bookingsApi.cancel(pending.booking.id);
      }
      setPending(null);
    } catch (error) {
      logError('booking:action', error);
      setActionError(userMessage(error));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <Loading />;
  }

  /**
   * Desenează cardul unei rezervări, cu statusul calculat față de `now`.
   *
   * @param {import('@/api/bookingsApi').Booking} b
   */
  const renderCard = (b) => {
    const machine = machines[b.machineId];
    const isCancelled = b.status === 'cancelled';
    const isPast = !isCancelled && b.end <= now;
    const inProgress = !isCancelled && b.start <= now && b.end > now;
    const minutesToStart = differenceInMinutes(b.start, now);

    let status = null;
    if (isCancelled) {
      status = { text: 'Programare anulată', mod: 'cancelled' };
    } else if (isPast) {
      status = { text: 'Finalizată', mod: 'done' };
    } else if (inProgress) {
      status = { text: <>În desfășurare · încă <LiveRemaining end={b.end} /></>, mod: 'active' };
    } else if (minutesToStart < 24 * 60) {
      status = { text: `Începe în ${formatDuration(Math.max(minutesToStart, 1))}`, mod: 'soon' };
    }

    const kind = inProgress ? 'release' : 'cancel';

    return (
      <li
        key={b.id}
        className={`my-bookings__card ${
          isCancelled ? 'my-bookings__card--cancelled' : isPast ? 'my-bookings__card--past' : ''
        }`}
      >
        <div className="my-bookings__card-top">
          <div className="my-bookings__card-icon">
            <MachineIcon type={machine?.type} size={26} />
          </div>

          <div className="my-bookings__card-info">
            <h3 className="my-bookings__card-name">
              {machine?.name ?? 'Mașină ștearsă'}
            </h3>
            <p className="my-bookings__card-time">
              <span className="my-bookings__card-hours">
                {format(b.start, 'HH:mm')} - {format(b.end, 'HH:mm')}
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
            <span className="my-bookings__card-reason-label">Motiv anulare:</span>{' '}
            <span className="my-bookings__card-reason-text">
              {b.cancelReason || 'Nespecificat'}
            </span>
          </div>
        )}

        {!isCancelled && !isPast && (kind === 'release' ? features.releaseBooking : features.cancelBooking) && (
          <button
            type="button"
            onClick={() => { setActionError(null); setPending({ booking: b, kind }); }}
            className={`my-bookings__card-btn my-bookings__card-btn--${kind}`}
          >
            {kind === 'release' ? 'Eliberează mașina' : 'Anulează rezervarea'}
          </button>
        )}
      </li>
    );
  };

  /**
   * Mesajul pentru o listă goală, cu buton spre mașini.
   *
   * @param {string} text
   */
  const emptyState = (text) => (
    <div className="my-bookings__empty">
      <p className="my-bookings__empty-text">{text}</p>
      <button
        type="button"
        onClick={handleGoToMachines}
        className="my-bookings__empty-btn"
      >
        Rezervă o mașină
      </button>
    </div>
  );

  const copy = pending ? CONFIRM_COPY[pending.kind] : null;

  return (
    <div className="my-bookings">
      <h2 className="my-bookings__title">
        Rezervările mele
      </h2>

      <SegmentedTabs
        label="Rezervări și statistici"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'upcoming', label: 'Programări', badge: sortedBookings.length },
          { value: 'stats', label: 'Statistici' },
        ]}
      />

      {/* ---------- Programări ---------- */}
      {tab === 'upcoming' && (
        bookingsByDay.length === 0 ? (
          emptyState('Nu ai nicio rezervare înregistrată.')
        ) : (
          bookingsByDay.map((group) => (
            <section key={group.date.toDateString()}>
              <h3 className="my-bookings__day-heading">
                {dayLabel(group.date, now)}
                <span className="my-bookings__day-date"> · {format(group.date, 'dd MMM', { locale: ro })}</span>
              </h3>
              <ul className="my-bookings__list">{group.items.map(renderCard)}</ul>
            </section>
          ))
        )
      )}

      {/* ---------- Statistici ---------- */}
      {tab === 'stats' && (
        stats.totalMinutes === 0 ? (
          emptyState('Statisticile apar după prima ta utilizare a unei mașini.')
        ) : (
          <>
            <div className="my-bookings__stats-grid">
              <StatTile label="Timp total folosit" value={formatDuration(stats.totalMinutes)} />
              <StatTile label="Rezervări folosite" value={stats.sessions} />
            </div>

            <UsageChart rows={stats.rows} />

            {stats.top && (
              <p className="my-bookings__top-machine">
                Cea mai folosită: <span className="my-bookings__top-machine-name">{stats.top.name}</span>
              </p>
            )}
          </>
        )
      )}

      {/* Fereastra de confirmare */}
      {pending && copy && (
        <ConfirmDialog
          title={copy.title}
          text={copy.text}
          error={actionError}
          confirmLabel={copy.confirm}
          cancelLabel={copy.cancel}
          danger={copy.danger}
          busy={busy}
          onConfirm={runAction}
          onClose={() => setPending(null)}
        >
          {machines[pending.booking.machineId]?.name ?? 'Mașină ștearsă'}
          {' · '}
          {format(pending.booking.start, 'dd MMM', { locale: ro })}, {format(pending.booking.start, 'HH:mm')} - {format(pending.booking.end, 'HH:mm')}
        </ConfirmDialog>
      )}
    </div>
  );
};

export default MyBookings;
