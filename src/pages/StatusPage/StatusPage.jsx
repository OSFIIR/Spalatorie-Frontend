/**
 * @fileoverview Starea backendului, reîmprospătată automat la fiecare 30 de secunde.
 *
 * Două lucruri vin în timp real, nu la 30 de secunde:
 * - numărul de utilizatori conectați acum (cardul „Live”), primit prin WebSocket pe topicul
 *   `/topic/superadmin/online` (vezi conexiunea globală din `api/live.js`);
 * - coloana „Online acum” din lista „Pe cămin”, din același mesaj.
 *
 * Până vine primul mesaj live, folosim valorile din cererea HTTP (`utilizatoriLive` și `online`
 * din `/monitor/camine`), ca pagina să nu arate goluri.
 */
import { useEffect, useState } from 'react';
import { FiActivity, FiCalendar, FiDatabase, FiMail, FiServer, FiTrash2, FiUsers } from 'react-icons/fi';
import { monitorApi } from '@/api/monitorApi';
import { LIVE_EVENTS } from '@/api/live';

const REFRESH_INTERVAL_MS = 30_000;
const CLOCK_INTERVAL_MS = 1_000;
const DAY_SECONDS = 24 * 60 * 60;

const plural = (value, singular, pluralForm) => `${value} ${value === 1 ? singular : pluralForm}`;

const formatUptime = (seconds) => {
  const safeSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
  const days = Math.floor(safeSeconds / DAY_SECONDS);
  const hours = Math.floor((safeSeconds % DAY_SECONDS) / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);

  if (days > 0)
    return [plural(days, 'zi', 'zile'), hours > 0 ? plural(hours, 'oră', 'ore') : null].filter(Boolean).join(' ');
  if (hours > 0)
    return [plural(hours, 'oră', 'ore'), minutes > 0 ? plural(minutes, 'minut', 'minute') : null]
      .filter(Boolean)
      .join(' ');
  if (minutes > 0) return plural(minutes, 'minut', 'minute');
  return plural(safeSeconds, 'secundă', 'secunde');
};

const parseCleanupTime = (value) => {
  if (typeof value !== 'string') return null;
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/);
  if (!match) return null;
  const [, day, month, year, hour, minute] = match;
  const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute));
  const isValid =
    date.getFullYear() === Number(year) &&
    date.getMonth() === Number(month) - 1 &&
    date.getDate() === Number(day) &&
    date.getHours() === Number(hour) &&
    date.getMinutes() === Number(minute);
  return isValid ? date.getTime() : null;
};

const ageLabel = (updatedAt, now) => {
  if (!updatedAt) return 'Încă nu s-a actualizat';
  const seconds = Math.max(0, Math.floor((now - updatedAt) / 1000));
  return `Actualizat acum ${seconds} s`;
};

const statusNames = {
  ok: 'Normal',
  warning: 'Atenție',
  error: 'Problemă',
  info: 'Informativ',
};

const StatusCard = ({ title, icon: Icon, status, children }) => (
  <article className={`sa-monitor-card sa-monitor-card--${status}`}>
    <header className="sa-monitor-card__head">
      <h3>
        <Icon size={18} aria-hidden="true" />
        {title}
      </h3>
      {/* cardurile „info” sunt doar cifre, fără stare de sănătate: nu le punem punct */}
      {status !== 'info' && <span className="sa-monitor-card__badge">{statusNames[status]}</span>}
    </header>
    <div className="sa-monitor-card__body">{children}</div>
  </article>
);

/**
 * Lista „Pe cămin”: un rând pe cămin, cu utilizatorii în total, cei neaprobați și cei conectați acum.
 *
 * @param {object} props
 * @param {Array<{ caminName: string, total: number, neaprobati: number, online: number }> | null} props.camine
 *   Lista de la server, sau `null` cât se încarcă.
 * @param {string | null} props.error Eroarea cererii, dacă a eșuat.
 * @param {Record<string, number> | null} props.onlineLive Conectații pe cămin, din mesajul live (sau `null`).
 * @returns {import('react').JSX.Element}
 */
const CaminUsersList = ({ camine, error, onlineLive }) => {
  if (error) return <p className="sa-muted">Lista pe cămin nu e disponibilă: {error}</p>;
  if (camine === null) return <p className="sa-muted">Se încarcă...</p>;
  if (camine.length === 0) return <p className="sa-muted">Niciun cămin.</p>;

  // Căminele cu cei mai mulți utilizatori primele: acolo e cel mai probabil să cauți ceva.
  const sorted = [...camine].sort((a, b) => b.total - a.total || a.caminName.localeCompare(b.caminName, 'ro'));

  return (
    <ul className="sa-rows">
      {sorted.map((camin) => {
        // Valoarea live are prioritate; dacă încă n-a venit, folosim cea din cererea HTTP.
        const online = onlineLive ? (onlineLive[camin.caminName] ?? 0) : camin.online;
        return (
          <li key={camin.caminName} className="sa-card sa-row sa-camin-users">
            <span className="sa-pill sa-pill--next">{camin.caminName}</span>
            <span className="sa-camin-users__stat">
              <strong>{camin.total}</strong> {camin.total === 1 ? 'utilizator' : 'utilizatori'}
            </span>
            <span className="sa-camin-users__stat sa-muted">
              {camin.neaprobati} {camin.neaprobati === 1 ? 'neaprobat' : 'neaprobați'}
            </span>
            <span
              className={`sa-camin-users__stat sa-camin-users__online ${online > 0 ? 'sa-camin-users__online--on' : ''}`}
            >
              <span className="sa-camin-users__dot" aria-hidden="true" />
              {online} online acum
            </span>
          </li>
        );
      })}
    </ul>
  );
};

export default function StatusPage() {
  const [data, setData] = useState(null);
  const [camine, setCamine] = useState(null);
  const [camineError, setCamineError] = useState(null);
  /** Ultimul mesaj live `{ total, camine }`, sau `null` până vine primul. */
  const [online, setOnline] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    let requestInFlight = false;

    const refresh = async () => {
      if (requestInFlight) return;
      requestInFlight = true;
      if (active) setRefreshing(true);
      // Lista pe cămin e cerută separat: dacă ea eșuează, restul paginii merge în continuare.
      monitorApi
        .getCamine()
        .then((list) => {
          if (!active) return;
          setCamine(list ?? []);
          setCamineError(null);
        })
        .catch((requestError) => {
          if (active) setCamineError(requestError.message);
        });
      try {
        const status = await monitorApi.getStatus();
        if (active) {
          setData(status);
          setError(null);
          setUpdatedAt(Date.now());
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        requestInFlight = false;
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    refresh();
    const refreshTimer = setInterval(refresh, REFRESH_INTERVAL_MS);
    const clockTimer = setInterval(() => {
      if (active) setNow(Date.now());
    }, CLOCK_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(refreshTimer);
      clearInterval(clockTimer);
    };
  }, []);

  // Conexiunea globală este deja activă; pagina doar ascultă evenimentele cât e montată.
  useEffect(() => {
    const onOnline = (event) => setOnline(event.detail);
    const onReconnect = () => setOnline(null);
    window.addEventListener(LIVE_EVENTS.ONLINE, onOnline);
    window.addEventListener(LIVE_EVENTS.RECONNECTED, onReconnect);
    return () => {
      window.removeEventListener(LIVE_EVENTS.ONLINE, onOnline);
      window.removeEventListener(LIVE_EVENTS.RECONNECTED, onReconnect);
    };
  }, []);

  if (loading) {
    return (
      <section>
        <div className="sa-page-head">
          <h2 className="sa-page-title">Stare backend</h2>
          <p className="sa-page-sub">Se încarcă datele de monitorizare...</p>
        </div>
      </section>
    );
  }

  if (!data) {
    return (
      <section>
        <div className="sa-page-head">
          <h2 className="sa-page-title">Stare backend</h2>
          <p className="sa-page-sub">Monitorizare automată la fiecare 30 de secunde.</p>
        </div>
        <p className="sa-error" role="alert">
          {error || 'Nu s-au putut încărca datele de monitorizare.'}
        </p>
      </section>
    );
  }

  const memoryUsage = data.memorieMaximaMb > 0 ? (data.memorieFolositaMb / data.memorieMaximaMb) * 100 : 0;
  const memoryPercent = Math.round(memoryUsage);
  const serverStatus = memoryUsage > 85 ? 'error' : memoryUsage > 70 ? 'warning' : 'ok';
  const databaseStatus = !data.dbOk || data.dbMs > 500 ? 'error' : data.dbMs > 250 ? 'warning' : 'ok';
  const emailStatus = data.emailuriEsuateAzi > 0 ? 'error' : 'ok';
  const cleanupRunAt = parseCleanupTime(data.curatareUltimaRulare);
  const cleanupAgeDays = cleanupRunAt == null ? Infinity : (now - cleanupRunAt) / (DAY_SECONDS * 1000);
  const cleanupStatus = !data.curatareActiva
    ? 'info'
    : cleanupAgeDays > 8
      ? 'error'
      : cleanupAgeDays > 7
        ? 'warning'
        : 'ok';

  return (
    <section>
      <div className="sa-page-head sa-monitor-head">
        <div>
          <h2 className="sa-page-title">Stare backend</h2>
          <p className="sa-page-sub">Monitorizare automată la fiecare 30 de secunde.</p>
        </div>
        <p className="sa-monitor-updated" aria-live="polite">
          {ageLabel(updatedAt, now)}
          {refreshing && <span> · Se actualizează</span>}
        </p>
      </div>

      {error && (
        <p className="sa-monitor-error" role="alert">
          Actualizarea a eșuat: {error}. Sunt afișate ultimele date primite.
        </p>
      )}

      {/* Întâi sănătatea sistemului (are stare: normal / atenție / problemă), apoi cifrele de activitate */}
      <h3 className="sa-monitor-section" data-tutorial="superadmin-health-heading">
        Sănătate
      </h3>
      <div className="sa-monitor-grid">
        <StatusCard title="Server" icon={FiServer} status={serverStatus}>
          <strong className="sa-monitor-value">{formatUptime(data.uptimeSecunde)}</strong>
          <p>Uptime</p>
          <p>
            Memorie: {data.memorieFolositaMb} / {data.memorieMaximaMb} MB ({memoryPercent}%)
          </p>
        </StatusCard>
        <StatusCard title="Bază de date" icon={FiDatabase} status={databaseStatus}>
          <strong className="sa-monitor-value">{data.dbOk ? `${data.dbMs} ms` : 'Nu răspunde'}</strong>
          <p>{data.dbOk ? 'Timp răspuns interogare' : 'Conexiunea la baza de date a eșuat'}</p>
        </StatusCard>
        <StatusCard title="Emailuri azi" icon={FiMail} status={emailStatus}>
          <strong className="sa-monitor-value">{data.emailuriTrimiseAzi} trimise</strong>
          <p>{data.emailuriEsuateAzi} eșuate</p>
        </StatusCard>
        <StatusCard title="Curățare" icon={FiTrash2} status={cleanupStatus}>
          <strong className="sa-monitor-value">{data.curatareActiva ? 'Automată: pornită' : 'Automată: oprită'}</strong>
          <p>Ultima rulare: {data.curatareUltimaRulare || 'niciodată'}</p>
          <p>{data.curatareUltimeleProgramariSterse} programări șterse</p>
        </StatusCard>
      </div>

      <h3 className="sa-monitor-section" data-tutorial="superadmin-activity-heading">
        Activitate
      </h3>
      <div className="sa-monitor-grid">
        <StatusCard title="Live (WebSocket)" icon={FiActivity} status="info">
          <strong className="sa-monitor-value">{online ? online.total : data.utilizatoriLive}</strong>
          <p>Utilizatori conectați acum{online ? ' · în timp real' : ''}</p>
        </StatusCard>
        <StatusCard title="Utilizatori" icon={FiUsers} status="info">
          <strong className="sa-monitor-value">{data.utilizatoriTotal} total</strong>
          <p>{data.utilizatoriNeaprobati} așteaptă aprobare</p>
        </StatusCard>
        <StatusCard title="Programări" icon={FiCalendar} status="info">
          <strong className="sa-monitor-value">{data.programariAzi} azi</strong>
          <p>{data.programariViitoare} în viitor</p>
        </StatusCard>
      </div>

      <h3 className="sa-monitor-section">Pe cămin</h3>
      <CaminUsersList camine={camine} error={camineError} onlineLive={online?.camine ?? null} />
    </section>
  );
}
