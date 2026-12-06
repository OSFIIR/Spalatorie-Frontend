/**
 * @fileoverview Panoul de administrare al căminului (`/admin`), vizibil doar adminilor aprobați
 * (și super adminului, pentru căminul în care a intrat).
 *
 * SECȚIUNILE PANOURILOR (sidebar pe desktop, bară jos pe mobil)
 * 1. Dashboard: statistici rapide, disponibilitate sistem, emailurile trimise azi (`EmailUsageCard`)
 *    și board cu programări.
 * 2. Mașini & Mentenanță: mașini active/oprite, lista mentenanțelor (cu ștergere) și creare intervale de
 *    mentenanță (cu motiv și email).
 * 3. Programări: toate rezervările viitoare, filtre (toate, în curs, viitoare, anulate, consecutive),
 *    anulare cu motiv (6–500 caractere) și ștergere.
 * 4. Utilizatori: aprobare/dezactivare, rol admin/user, mutare în altă cameră/cămin, ștergere cont.
 * 5. Setări: program, zile în avans, număr mașini/uscătoare, limită zilnică și datele căminului (`CaminDetailsCard`).
 */
import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  FiChevronDown,
  FiChevronUp,
  FiMinus,
  FiPlus,
  FiTool,
  FiSliders,
  FiClock,
  FiCalendar,
  FiUser,
  FiUsers,
  FiSearch,
  FiGrid,
  FiArrowLeft,
  FiSun,
  FiMoon,
  FiCheck,
  FiX,
  FiTrash2,
  FiShield,
  FiPhone,
  FiMail,
  FiHome,
  FiAlertCircle,
  FiRepeat,
} from 'react-icons/fi';
import {
  addDays,
  subDays,
  format,
  differenceInMinutes,
  isSameDay,
} from 'date-fns';
import { useSession } from '@/context/SessionProvider';
import { features, MAX_MACHINES } from '@/config/features';
import { machinesApi } from '@/api/machinesApi';
import { bookingsApi } from '@/api/bookingsApi';
import { settingsApi } from '@/api/caminApi';
import { maintenanceApi } from '@/api/maintenanceApi';
import { usersApi } from '@/api/usersApi';
import { EMAIL_RE } from '@/models/profileModel';
import { userMessage } from '@/api/errors';
import { logError } from '@/utils/logger';
import { useSettings } from '@/hooks/useSettings';
import { useMachines } from '@/hooks/useMachines';
import MachineIcon from '@/components/MachineIcon/MachineIcon';
import Logo from '@/components/Logo/Logo';
import ActingBanner from '@/components/ActingBanner/ActingBanner';
import ToggleSwitch from '@/components/ToggleSwitch/ToggleSwitch';
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog';
import Loading from '@/components/Loading/Loading';
import CaminDetailsCard from './CaminDetailsCard';
import EmailUsageCard from './EmailUsageCard';
import DryerStyleChoice from '@/components/DryerStyleChoice/DryerStyleChoice';
import MoveUserDialog from './MoveUserDialog';
import {
  validateSettings,
  SLOT_MINUTES,
  DEFAULT_SETTINGS,
  formatClock,
  formatDuration,
  DRYER_STYLES,
} from '@/models/settingsModel';
import './AdminPanel.scss';

/** Orele posibile de deschidere: 00:00, 00:30, ... 23:30 (în minute). */
const OPEN_OPTIONS = Array.from({ length: (24 * 60) / SLOT_MINUTES }, (_, i) => i * SLOT_MINUTES);
/** Orele posibile de închidere: 00:30 ... 24:00 (mereu după o oră de deschidere). */
const CLOSE_OPTIONS = OPEN_OPTIONS.map((m) => m + SLOT_MINUTES);

/**
 * @param {string} iso `2026-11-21`.
 * @returns {string} `21/11/2026`.
 */
const formatIsoDateRo = (iso) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

/**
 * @param {string} startDate ISO.
 * @param {string} [endDate] ISO; dacă lipsește sau e aceeași zi, afișăm o singură dată.
 * @returns {string} Ex. „21/11/2026 - 23/11/2026”.
 */
const formatMaintDateRange = (startDate, endDate) => {
  const startLabel = formatIsoDateRo(startDate);
  if (!endDate || endDate === startDate) return startLabel;
  return `${startLabel} - ${formatIsoDateRo(endDate)}`;
};

/**
 * Grupează orele selectate pentru mentenanță în intervale continue.
 * Ex. [600, 630, 660] (10:00, 10:30, 11:00) → [{ startMinutes: 600, endMinutes: 690 }].
 *
 * @param {number[]} selectedTimes Orele bifate, în minute.
 * @param {number} closeMinutes Ora de închidere a spălătoriei.
 * @returns {Array<{ startMinutes: number, endMinutes: number }>}
 */
const buildMaintenanceRanges = (selectedTimes, closeMinutes) => {
  if (!Array.isArray(selectedTimes) || selectedTimes.length === 0) return [];
  const sorted = [...new Set(selectedTimes)].sort((a, b) => a - b);
  const groups = [];

  sorted.forEach((t) => {
    const last = groups[groups.length - 1];
    if (last && t === last[last.length - 1] + SLOT_MINUTES) {
      last.push(t);
    } else {
      groups.push([t]);
    }
  });

  return groups.map((g) => {
    const first = g[0];
    const last = g[g.length - 1];
    if (g.length > 1 && last === closeMinutes) {
      return { startMinutes: first, endMinutes: closeMinutes };
    }
    if (g.length === 1 && first === closeMinutes) {
      return {
        startMinutes: Math.max(0, closeMinutes - SLOT_MINUTES),
        endMinutes: closeMinutes,
      };
    }
    return {
      startMinutes: first,
      endMinutes: Math.min(24 * 60, last + SLOT_MINUTES),
    };
  });
};

/**
 * Inele concentrice SVG pentru disponibilitatea sistemului.
 *
 * @param {{ items: Array<{ label: string, percent: number, color: string }> }} props
 */
const ConcentricRings = ({ items }) => {
  const size = 136;
  const center = size / 2;
  const radii = [54, 41, 28];

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="adm__rings-svg"
      aria-hidden="true"
    >
      {items.slice(0, 3).map((item, idx) => {
        const r = radii[idx];
        const circumference = 2 * Math.PI * r;
        const pct = Math.max(0, Math.min(100, item.percent || 0));
        const visiblePct = pct === 0 ? 1 : pct;
        const dashOffset = circumference - (visiblePct / 100) * circumference;

        return (
          <g key={item.label}>
            <circle
              cx={center}
              cy={center}
              r={r}
              fill="none"
              stroke="var(--dashboard-ring-track)"
              strokeWidth="7"
            />
            <circle
              cx={center}
              cy={center}
              r={r}
              fill="none"
              stroke={item.color}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform={`rotate(-90 ${center} ${center})`}
              className="adm__ring-progress"
            />
          </g>
        );
      })}
    </svg>
  );
};

/**
 * @param {{ theme?: 'light' | 'dark', toggleTheme?: () => void }} props
 * @returns {import('react').JSX.Element}
 */
const AdminPanel = ({ theme = 'light', toggleTheme }) => {
  const { isAdmin, user } = useSession();
  const {
    openMinutes,
    closeMinutes,
    maxSlots,
    maxWasherSlotsPerDay,
    maxDryerSlotsPerDay,
    blockPastSlots,
    maxAdvanceDays,
    dryerStyle,
    loading,
  } = useSettings();

  const saved = useMemo(
    () => ({
      openMinutes,
      closeMinutes,
      maxSlots,
      maxWasherSlotsPerDay,
      maxDryerSlotsPerDay,
      blockPastSlots,
      maxAdvanceDays,
      dryerStyle,
    }),
    [
      openMinutes,
      closeMinutes,
      maxSlots,
      maxWasherSlotsPerDay,
      maxDryerSlotsPerDay,
      blockPastSlots,
      maxAdvanceDays,
      dryerStyle,
    ]
  );

  // Mașinile de spălat primele, apoi uscătoarele, fiecare grup după nume („Mașina 2” înainte de „Mașina 10”).
  const { machines: machineList, machinesById: machinesMap } = useMachines();
  const machines = useMemo(
    () =>
      [...machineList].sort((a, b) => {
        if (a.type !== b.type) return a.type === 'washer' ? -1 : 1;
        return a.name.localeCompare(b.name, 'ro', { numeric: true });
      }),
    [machineList]
  );

  // Navigare Sidebar / Bottom Bar
  const [activeSection, setActiveSection] = useState('dashboard'); // 'dashboard' | 'bookings' | 'machines' | 'users' | 'settings'
  const [bookingsSubFilter, setBookingsSubFilter] = useState('all'); // 'all' | 'in_progress' | 'upcoming' | 'cancelled'
  const [bookingsNavOpen, setBookingsNavOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Tab-uri mobile pentru vizualizarea pe câte o singură coloană pe telefon
  const [dashMobileCol, setDashMobileCol] = useState('upcoming'); // 'upcoming' | 'in_progress' | 'completed'
  const [machinesMobileCol, setMachinesMobileCol] = useState('active'); // 'active' | 'maint' | 'stopped'
  const [usersMobileCol, setUsersMobileCol] = useState('active'); // 'pending' | 'active' | 'admins'

  // Formular modal Mentenanță
  const [maintModalOpen, setMaintModalOpen] = useState(false);

  const [togglingMachineId, setTogglingMachineId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [washerCountDraft, setWasherCountDraft] = useState(null);
  const [dryerCountDraft, setDryerCountDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'ok' | 'error', text }

  // Stare Utilizatori
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [busyUserId, setBusyUserId] = useState(null);
  const [movingUser, setMovingUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  // Stare Mentenanță
  const [maintenances, setMaintenances] = useState([]);
  const [maintStartDate, setMaintStartDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [maintEndDate, setMaintEndDate] = useState('');
  const [maintMachineIds, setMaintMachineIds] = useState([]);
  const [maintMotiv, setMaintMotiv] = useState('');
  const [maintSendEmail, setMaintSendEmail] = useState(true);
  const [maintSelectedTimes, setMaintSelectedTimes] = useState([]);
  const [addingMaint, setAddingMaint] = useState(false);
  /**
   * Programările pe care le-ar anula mentenanța din formular, găsite la „Salvează”:
   * `{ input, list }`, unde `input` sunt datele formularului (trimise apoi la creare) și `list` programările.
   * Cât timp nu e `null`, e deschis dialogul de confirmare.
   */
  const [maintConflicts, setMaintConflicts] = useState(null);
  const [deletingMaintId, setDeletingMaintId] = useState(null);
  /** Mentenanța pentru care e deschis dialogul „Ștergi intervalul?” (`null` = dialog închis). */
  const [maintToDelete, setMaintToDelete] = useState(null);
  /** Eroarea arătată în dialogul de ștergere a mentenanței, dacă serverul refuză. */
  const [maintDeleteError, setMaintDeleteError] = useState(null);

  // Stare Programări
  const [allBookings, setAllBookings] = useState([]);
  const [bookingSearch, setBookingSearch] = useState('');
  const [onlyConsecutive, setOnlyConsecutive] = useState(false);
  const [sortDesc, setSortDesc] = useState(true);
  const [cancelReasons, setCancelReasons] = useState({});
  const [reasonErrorId, setReasonErrorId] = useState(null);
  const [busyBookingId, setBusyBookingId] = useState(null);

  // Ceas curent pentru progresul în timp real al ciclurilor
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!isAdmin) return undefined;

    const unsubMaint = maintenanceApi.subscribeAll(
      (list) => {
        const sorted = [...list].sort((a, b) => {
          if (a.startDate !== b.startDate) return b.startDate.localeCompare(a.startDate);
          return b.startMinutes - a.startMinutes;
        });
        setMaintenances(sorted);
      },
      (err) => logError('admin:maintenance', err)
    );

    const unsubBookings = bookingsApi.subscribeAll(
      (list) => setAllBookings(list),
      (err) => logError('admin:bookings', err)
    );

    const unsubUsers = usersApi.subscribeAll(
      (list) => {
        const sorted = [...list].sort((a, b) =>
          (a.name || '').localeCompare(b.name || '', 'ro', { numeric: true })
        );
        setUsers(sorted);
      },
      (err) => logError('admin:users', err)
    );

    return () => {
      unsubMaint();
      unsubBookings();
      unsubUsers();
    };
  }, [isAdmin]);

  // Mesajul "Salvat" dispare singur
  useEffect(() => {
    if (status?.type !== 'ok') return undefined;
    const t = setTimeout(() => setStatus(null), 3500);
    return () => clearTimeout(t);
  }, [status]);

  // Butoanele de timp pentru mentenanță (de la openMinutes la closeMinutes inclusiv, din 30 în 30 min)
  const maintTimeOptions = useMemo(() => {
    const start = openMinutes ?? DEFAULT_SETTINGS.openMinutes;
    const end = closeMinutes ?? DEFAULT_SETTINGS.closeMinutes;
    const opts = [];
    for (let m = start; m <= end; m += SLOT_MINUTES) {
      opts.push(m);
    }
    return opts;
  }, [openMinutes, closeMinutes]);

  // ID-urile programărilor care fac parte din intervale consecutive (aceeași mașină & zi, lipite)
  const consecutiveIds = useMemo(() => {
    const ids = new Set();
    const activeList = allBookings.filter((b) => b.status !== 'cancelled');
    for (let i = 0; i < activeList.length; i += 1) {
      for (let j = i + 1; j < activeList.length; j += 1) {
        const a = activeList[i];
        const b = activeList[j];
        if (
          a.machineId === b.machineId &&
          isSameDay(a.start, b.start) &&
          (a.end.getTime() === b.start.getTime() || b.end.getTime() === a.start.getTime())
        ) {
          ids.add(a.id);
          ids.add(b.id);
        }
      }
    }
    return ids;
  }, [allBookings]);

  // Categorisire programări după timp și status
  const categorizedBookings = useMemo(() => {
    const inProgress = [];
    const upcoming = [];
    const completed = [];
    const cancelled = [];

    allBookings.forEach((b) => {
      if (b.status === 'cancelled') {
        cancelled.push(b);
      } else if (b.start <= now && b.end > now) {
        inProgress.push(b);
      } else if (b.start > now) {
        upcoming.push(b);
      } else {
        completed.push(b);
      }
    });

    const sortAsc = (a, b) => a.start.getTime() - b.start.getTime();
    const sortDescFn = (a, b) => b.start.getTime() - a.start.getTime();

    inProgress.sort(sortAsc);
    upcoming.sort(sortAsc);
    completed.sort(sortDescFn);
    cancelled.sort(sortDescFn);

    return { inProgress, upcoming, completed, cancelled };
  }, [allBookings, now]);

  // Statistici pentru panoul superior
  const stats = useMemo(() => {
    const sevenDaysAgo = subDays(now, 7);
    const recentActive = allBookings.filter(
      (b) => b.status !== 'cancelled' && b.start >= sevenDaysAgo
    );
    const recentCompleted = allBookings.filter(
      (b) => b.status !== 'cancelled' && b.end <= now && b.start >= sevenDaysAgo
    );
    const pendingUsersCount = users.filter((u) => u.approved === false).length;
    const approvedUsersCount = users.filter((u) => u.approved !== false).length;
    const washers = machines.filter((machine) => machine.type === 'washer');
    const dryers = machines.filter((machine) => machine.type === 'dryer');
    const hasMaintenance = (machine) =>
      maintenances.some((maintenance) => maintenance.machineIds.includes(machine.id));
    const functionalWashers = washers.filter((machine) => !hasMaintenance(machine)).length;
    const functionalDryers = dryers.filter((machine) => !hasMaintenance(machine)).length;
    const washerPct = washers.length > 0 ? Math.floor((functionalWashers / washers.length) * 100) : 0;
    const dryerPct = dryers.length > 0 ? Math.floor((functionalDryers / dryers.length) * 100) : 0;
    const usersPct = users.length > 0 ? Math.round((approvedUsersCount / users.length) * 100) : 100;

    return {
      recentTotal: recentActive.length,
      recentDone: recentCompleted.length,
      maintCount: maintenances.length,
      pendingUsers: pendingUsersCount,
      rings: [
        { label: 'Mașini de spălat active', percent: washerPct, color: 'var(--dashboard-ring-washer)' },
        { label: 'Uscătoare active', percent: dryerPct, color: 'var(--dashboard-ring-dryer)' },
        { label: 'Conturi aprobate', percent: usersPct, color: 'var(--dashboard-ring-users)' },
      ],
    };
  }, [allBookings, users, machines, maintenances, now]);

  // Filtrare programări în secțiunea Programări
  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();

    const filtered = allBookings.filter((b) => {
      if (bookingsSubFilter === 'in_progress' && !(b.status !== 'cancelled' && b.start <= now && b.end > now)) {
        return false;
      }
      if (bookingsSubFilter === 'upcoming' && !(b.status !== 'cancelled' && b.start > now)) {
        return false;
      }
      if (bookingsSubFilter === 'cancelled' && b.status !== 'cancelled') {
        return false;
      }
      if (onlyConsecutive && !consecutiveIds.has(b.id)) {
        return false;
      }

      if (!q) return true;
      const machineName = (machinesMap[b.machineId]?.name ?? b.machineId).toLowerCase();
      const dateStr = format(b.start, 'dd/MM/yyyy').toLowerCase();
      const userName = (b.userName || b.userId || '').toLowerCase();
      const room = (b.room || '').toLowerCase();
      const reason = (b.cancelReason || '').toLowerCase();

      return (
        userName.includes(q) ||
        room.includes(q) ||
        machineName.includes(q) ||
        dateStr.includes(q) ||
        reason.includes(q)
      );
    });

    return filtered.sort((a, b) =>
      sortDesc ? b.start.getTime() - a.start.getTime() : a.start.getTime() - b.start.getTime()
    );
  }, [allBookings, bookingSearch, bookingsSubFilter, onlyConsecutive, consecutiveIds, machinesMap, sortDesc, now]);

  // Filtrare utilizatori
  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      const name = (u.name || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const room = (u.room || '').toLowerCase();
      const phone = (u.phone || '').toLowerCase();
      const role = (u.role || '').toLowerCase();
      return (
        name.includes(q) ||
        email.includes(q) ||
        room.includes(q) ||
        phone.includes(q) ||
        role.includes(q)
      );
    });
  }, [users, userSearch]);

  if (!isAdmin) {
    return (
      <div className="adm__forbidden">
        <p className="adm__forbidden-title">Acces interzis</p>
        <p className="adm__forbidden-text">Această pagină este doar pentru administratori.</p>
      </div>
    );
  }

  if (loading) {
    return <Loading />;
  }

  const activeDraft = draft ?? saved;

  const savedWasherCount = machines.filter((m) => m.type === 'washer').length;
  const savedDryerCount = machines.filter((m) => m.type === 'dryer').length;

  const activeWasherCount = washerCountDraft ?? savedWasherCount;
  const activeDryerCount = dryerCountDraft ?? savedDryerCount;

  const totalSlots = (activeDraft.closeMinutes - activeDraft.openMinutes) / SLOT_MINUTES;
  const countsDirty =
    activeWasherCount !== savedWasherCount || activeDryerCount !== savedDryerCount;
  const dirty =
    countsDirty ||
    activeDraft.openMinutes !== saved.openMinutes ||
    activeDraft.closeMinutes !== saved.closeMinutes ||
    activeDraft.maxSlots !== saved.maxSlots ||
    activeDraft.maxWasherSlotsPerDay !== saved.maxWasherSlotsPerDay ||
    activeDraft.maxDryerSlotsPerDay !== saved.maxDryerSlotsPerDay ||
    activeDraft.blockPastSlots !== saved.blockPastSlots ||
    activeDraft.maxAdvanceDays !== saved.maxAdvanceDays ||
    activeDraft.dryerStyle !== saved.dryerStyle;
  const error = validateSettings(activeDraft);

  const patch = (changes) => {
    setStatus(null);
    setDraft((d) => {
      const base = d ?? saved;
      const next = { ...base, ...changes };
      const total = (next.closeMinutes - next.openMinutes) / SLOT_MINUTES;
      next.maxSlots = Math.max(1, Math.min(next.maxSlots, total));
      next.maxWasherSlotsPerDay = Math.max(1, Math.min(next.maxWasherSlotsPerDay, total));
      next.maxDryerSlotsPerDay = Math.max(1, Math.min(next.maxDryerSlotsPerDay, total));
      return next;
    });
  };

  const handleToggleMachine = async (machine) => {
    if (togglingMachineId) return;
    const nextEnabled = machine.enabled === false;
    setTogglingMachineId(machine.id);
    setStatus(null);
    try {
      await machinesApi.setEnabled(machine.id, nextEnabled);
      setStatus({
        type: 'ok',
        text: `${machine.name} a fost ${nextEnabled ? 'activată' : 'dezactivată'}.`,
      });
    } catch (err) {
      logError('admin:machine-toggle', err);
      setStatus({ type: 'error', text: userMessage(err) });
    } finally {
      setTogglingMachineId(null);
    }
  };

  const handleToggleBlockPast = async () => {
    const nextVal = !activeDraft.blockPastSlots;
    const nextDraft = { ...activeDraft, blockPastSlots: nextVal };
    setDraft(nextDraft);
    setStatus(null);
    try {
      await settingsApi.update(nextDraft);
      setStatus({
        type: 'ok',
        text: `Blocarea orelor trecute a fost ${nextVal ? 'activată' : 'dezactivată'}.`,
      });
    } catch (err) {
      logError('settings:blockPast', err);
      setStatus({ type: 'error', text: userMessage(err) });
    }
  };

  const handleSave = async () => {
    if (error || !dirty || saving) return;
    setSaving(true);
    setStatus(null);
    try {
      if (countsDirty) {
        await machinesApi.syncCounts(activeWasherCount, activeDryerCount, machines);
      }
      await settingsApi.update(activeDraft);
      setDraft(null);
      setWasherCountDraft(null);
      setDryerCountDraft(null);
      setStatus({ type: 'ok', text: 'Setările au fost salvate.' });
    } catch (err) {
      logError('settings:update', err);
      setStatus({ type: 'error', text: userMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  /* ------------ Acțiuni Mentenanță ------------ */
  /**
   * Bifează/debifează o oră de mentenanță. Selecția rămâne mereu un singur interval continuu.
   *
   * @param {number} minutes
   */
  const toggleMaintTime = (minutes) => {
    setMaintSelectedTimes((prev) => {
      if (prev.length === 1 && prev[0] === minutes) return [];
      if (prev.length !== 1) return [minutes];
      const lo = Math.min(prev[0], minutes);
      const hi = Math.max(prev[0], minutes);
      return maintTimeOptions.filter((m) => m >= lo && m <= hi);
    });
  };

  const maintRange = buildMaintenanceRanges(maintSelectedTimes, closeMinutes)[0] ?? null;

  const allMaintSelected =
    maintTimeOptions.length > 0 &&
    maintTimeOptions.every((m) => maintSelectedTimes.includes(m));

  const handleSelectAllMaintSlots = () => {
    if (allMaintSelected) {
      setMaintSelectedTimes([]);
    } else {
      setMaintSelectedTimes([...maintTimeOptions]);
    }
  };

  const handleAddMaintenance = async () => {
    if (addingMaint) return;
    setStatus(null);

    if (!maintStartDate) {
      setStatus({ type: 'error', text: 'Selectează data de început pentru mentenanță.' });
      return;
    }
    if (maintEndDate && maintEndDate < maintStartDate) {
      setStatus({ type: 'error', text: 'Data de sfârșit nu poate fi înaintea datei de început.' });
      return;
    }
    if (maintMachineIds.length === 0) {
      setStatus({ type: 'error', text: 'Selectează cel puțin un aparat pentru mentenanță.' });
      return;
    }
    const ranges = buildMaintenanceRanges(maintSelectedTimes, closeMinutes);
    if (ranges.length === 0) {
      setStatus({ type: 'error', text: 'Selectează cel puțin un interval orar.' });
      return;
    }
    if (ranges.length > 1) {
      setStatus({ type: 'error', text: 'Selectează un singur interval orar continuu.' });
      return;
    }
    const motiv = maintMotiv.trim();
    if (motiv.length < 6 || motiv.length > 500) {
      setStatus({ type: 'error', text: 'Motivul trebuie să aibă între 6 și 500 de caractere.' });
      return;
    }

    const input = {
      machineIds: maintMachineIds,
      startDate: maintStartDate,
      endDate: maintEndDate || maintStartDate,
      startMinutes: ranges[0].startMinutes,
      endMinutes: ranges[0].endMinutes,
      motiv,
      sendEmail: maintSendEmail,
    };

    /* Pasul 1: întrebăm serverul ce programări s-ar anula. Dacă nu e niciuna, salvăm direct;
       altfel deschidem dialogul și salvăm abia după confirmare (pasul 2, `saveMaintenance`). */
    setAddingMaint(true);
    try {
      const conflicts = await maintenanceApi.previewConflicts(input);
      if (conflicts.length > 0) {
        setMaintConflicts({ input, list: conflicts });
        setAddingMaint(false);
        return;
      }
    } catch (err) {
      logError('admin:maintenance-preview', err);
      setStatus({ type: 'error', text: userMessage(err) });
      setAddingMaint(false);
      return;
    }
    await saveMaintenance(input);
  };

  /**
   * Pasul 2: creează mentenanța. Backendul anulează programările care se suprapun și trimite fiecărui
   * student afectat un email personal, cu motivul. Dacă bifa „Trimite email” e activă, restul căminului
   * primește și anunțul general (cei anulați nu-l mai primesc, au primit deja emailul personal).
   *
   * @param {object} input Datele din formular, aceleași trimise la previzualizare.
   */
  const saveMaintenance = async (input) => {
    setAddingMaint(true);
    try {
      await maintenanceApi.create(input);
      const cancelled = maintConflicts?.list.length ?? 0;
      setMaintConflicts(null);
      setMaintSelectedTimes([]);
      setMaintMachineIds([]);
      setMaintMotiv('');
      setMaintModalOpen(false);
      const cancelledText = cancelled > 0
        ? ` ${cancelled === 1 ? 'O programare a fost anulată' : `${cancelled} programări au fost anulate`}, iar studenții afectați au primit email.`
        : '';
      setStatus({
        type: 'ok',
        text: `Mentenanța a fost adăugată.${cancelledText}${input.sendEmail ? ' Restul căminului primește anunțul pe email.' : ''}`,
      });
    } catch (err) {
      logError('admin:maintenance-create', err);
      setMaintConflicts(null);
      setStatus({ type: 'error', text: userMessage(err) });
    } finally {
      setAddingMaint(false);
    }
  };

  /**
   * Șterge mentenanța aleasă în dialogul de confirmare. După ștergere, aparatele redevin rezervabile în acel
   * interval, live, pentru toți studenții. Programările anulate de mentenanță NU revin: rămân anulate.
   */
  const handleDeleteMaintenance = async () => {
    const target = maintToDelete;
    if (!target || deletingMaintId) return;
    setDeletingMaintId(target.id);
    setMaintDeleteError(null);
    setStatus(null);
    try {
      await maintenanceApi.remove(target.id);
      setMaintToDelete(null);
      setStatus({ type: 'ok', text: 'Intervalul de mentenanță a fost șters.' });
    } catch (err) {
      logError('admin:maintenance-delete', err);
      setMaintDeleteError(userMessage(err));
    } finally {
      setDeletingMaintId(null);
    }
  };

  /* ------------ Acțiuni Programări ------------ */
  const handleCancelBooking = async (booking) => {
    if (busyBookingId || booking.status === 'cancelled') return;
    const reason = (cancelReasons[booking.id] ?? '').trim();

    if (reason.length < 6) {
      setReasonErrorId(booking.id);
      setStatus({
        type: 'error',
        text: 'Introdu un motiv de cel puțin 6 caractere în câmpul „Motiv anulare...” înainte de a anula programarea.',
      });
      return;
    }

    setBusyBookingId(booking.id);
    setReasonErrorId(null);
    setStatus(null);
    try {
      await bookingsApi.adminCancel(booking.id, reason);
      setStatus({ type: 'ok', text: 'Programarea a fost anulată.' });
    } catch (err) {
      logError('admin:booking-cancel', err);
      setStatus({ type: 'error', text: userMessage(err) });
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleDeleteBooking = async (booking) => {
    if (busyBookingId) return;
    setBusyBookingId(booking.id);
    setStatus(null);
    try {
      await bookingsApi.remove(booking.id);
      setStatus({ type: 'ok', text: 'Programarea a fost ștearsă integral.' });
    } catch (err) {
      logError('admin:booking-delete', err);
      setStatus({ type: 'error', text: userMessage(err) });
    } finally {
      setBusyBookingId(null);
    }
  };

  /* ------------ Acțiuni Utilizatori ------------ */
  const handleToggleUserApproved = async (targetUser) => {
    if (busyUserId) return;
    const nextApproved = !targetUser.approved;
    setBusyUserId(targetUser.id);
    setStatus(null);
    try {
      await usersApi.setApproved(targetUser.email, nextApproved);
      setStatus({
        type: 'ok',
        text: `Utilizatorul ${targetUser.name || targetUser.email || targetUser.id} a fost ${
          nextApproved ? 'activat' : 'dezactivat'
        }.`,
      });
    } catch (err) {
      logError('admin:user-approved', err);
      setStatus({ type: 'error', text: userMessage(err) });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleToggleUserRole = async (targetUser) => {
    if (busyUserId) return;
    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';
    setBusyUserId(targetUser.id);
    setStatus(null);
    try {
      await usersApi.setRole(targetUser.email, nextRole);
      setStatus({
        type: 'ok',
        text: `Rolul utilizatorului ${targetUser.name || targetUser.email || targetUser.id} a fost schimbat în ${nextRole}.`,
      });
    } catch (err) {
      logError('admin:user-role', err);
      setStatus({ type: 'error', text: userMessage(err) });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDeleteUser = async () => {
    const target = deletingUser;
    if (!target || busyUserId) return;
    setBusyUserId(target.id);
    setDeleteError(null);
    try {
      await usersApi.remove(target.id);
      setDeletingUser(null);
      setStatus({ type: 'ok', text: `Utilizatorul ${target.name || target.email} a fost șters.` });
    } catch (err) {
      logError('admin:user-delete', err);
      setDeleteError(userMessage(err));
    } finally {
      setBusyUserId(null);
    }
  };

  const cleanUserEmail = userEmail.trim().toLowerCase();
  const userEmailValid = EMAIL_RE.test(cleanUserEmail);

  const handleUserByEmail = (action) => {
    if (!userEmailValid) {
      setStatus({ type: 'error', text: 'Introdu un email valid.' });
      return;
    }
    const target = { id: cleanUserEmail, email: cleanUserEmail };
    if (action === 'approve') handleToggleUserApproved({ ...target, approved: false });
    else if (action === 'disable') handleToggleUserApproved({ ...target, approved: true });
    else if (action === 'admin') handleToggleUserRole({ ...target, role: 'user' });
    else handleToggleUserRole({ ...target, role: 'admin' });
  };

  const maxDateLabel = format(
    addDays(
      new Date(),
      Number.isInteger(activeDraft.maxAdvanceDays) && activeDraft.maxAdvanceDays >= 1
        ? activeDraft.maxAdvanceDays
        : 1
    ),
    'dd/MM/yyyy'
  );

  // Calcul progres pentru o programare (0% pentru viitoare, 100% pentru finalizate, % real pentru în curs)
  const getBookingProgress = (b) => {
    const totalMin = Math.max(30, differenceInMinutes(b.end, b.start));
    const totalSlotsCount = Math.max(1, Math.round(totalMin / SLOT_MINUTES));
    if (b.status === 'cancelled') {
      return { percent: 0, doneSlots: 0, totalSlots: totalSlotsCount };
    }
    if (now >= b.end) {
      return { percent: 100, doneSlots: totalSlotsCount, totalSlots: totalSlotsCount };
    }
    if (now <= b.start) {
      return { percent: 0, doneSlots: 0, totalSlots: totalSlotsCount };
    }
    const elapsedMin = Math.max(0, differenceInMinutes(now, b.start));
    const pct = Math.min(99, Math.round((elapsedMin / totalMin) * 100));
    const doneSlots = Math.min(totalSlotsCount, Math.floor(elapsedMin / SLOT_MINUTES));
    return { percent: pct, doneSlots, totalSlots: totalSlotsCount };
  };

  const renderBookingCard = (b, accentClass = 'adm__kcard--cyan') => {
    const isCancelled = b.status === 'cancelled';
    const isInProgress = !isCancelled && b.start <= now && b.end > now;
    const isConsecutive = consecutiveIds.has(b.id);
    const machine = machinesMap[b.machineId];
    const machineName = machine?.name ?? b.machineId;
    const isDryer = machine?.type === 'dryer';
    const durationMin = Math.max(0, differenceInMinutes(b.end, b.start));
    const { percent, doneSlots, totalSlots: cardSlots } = getBookingProgress(b);
    const reasonValue = isCancelled ? b.cancelReason || '' : cancelReasons[b.id] ?? '';
    const isBusy = busyBookingId === b.id;

    return (
      <article
        key={b.id}
        className={`adm__kcard ${accentClass} ${isCancelled ? 'adm__kcard--cancelled' : ''}`}
      >
        <div className="adm__kcard-top">
          <div>
            <h4 className="adm__kcard-title">{machineName}</h4>
            <div className="adm__kcard-tags">
              <span className={`adm__kcard-tag ${isDryer ? 'adm__kcard-tag--pink' : 'adm__kcard-tag--cyan'}`}>
                {isDryer ? 'Uscător' : 'Mașină de spălat'}
              </span>
              {isConsecutive && (
                <span className="adm__kcard-tag adm__kcard-tag--amber">
                  Consecutiv
                </span>
              )}
              {isCancelled && (
                <span className="adm__kcard-tag adm__kcard-tag--red">
                  Anulat
                </span>
              )}
            </div>
          </div>
          <span className="adm__kcard-date">{format(b.start, 'dd/MM/yyyy')}</span>
        </div>

        <p className="adm__kcard-desc">
          Rezervat de <strong>{b.userName || b.userId || 'Utilizator'}</strong>
          {b.room ? ` (Camera ${b.room})` : ''} în intervalul{' '}
          <strong>
            {format(b.start, 'HH:mm')} – {format(b.end, 'HH:mm')}
          </strong>
          .
        </p>

        <div className="adm__kcard-meta">
          <span className="adm__kcard-meta-item">
            <FiClock size={14} aria-hidden="true" />
            {durationMin} min
          </span>
          {b.room && (
            <span className="adm__kcard-meta-item">
              <FiHome size={14} aria-hidden="true" />
              Cam. {b.room}
            </span>
          )}
        </div>

        {isInProgress && (
          <div className="adm__kcard-progress">
            <div className="adm__kcard-progress-row">
              <span className="adm__kcard-progress-pct">{percent}%</span>
              <div className="adm__kcard-progress-track">
                <div
                  className="adm__kcard-progress-fill"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <span className="adm__kcard-progress-count">
                {doneSlots}/{cardSlots}
              </span>
            </div>
          </div>
        )}

        {features.adminCancelBooking && (
          <div className="adm__kcard-actions">
            <input
              type="text"
              placeholder="Motiv anulare..."
              value={reasonValue}
              disabled={isCancelled || isBusy}
              onChange={(e) => {
                const val = e.target.value;
                setCancelReasons((prev) => ({ ...prev, [b.id]: val }));
                if (reasonErrorId === b.id) setReasonErrorId(null);
              }}
              className={`adm__kcard-input ${
                reasonErrorId === b.id ? 'adm__kcard-input--error' : ''
              }`}
            />
            <div className="adm__kcard-btns">
              <button
                type="button"
                disabled={isCancelled || isBusy}
                onClick={() => handleCancelBooking(b)}
                className="adm__kcard-btn adm__kcard-btn--warn"
              >
                {isCancelled ? 'Anulat' : 'Anulează'}
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleDeleteBooking(b)}
                className="adm__kcard-btn adm__kcard-btn--danger adm__kcard-btn--icon"
                aria-label="Șterge"
                title="Șterge definitiv"
              >
                <FiTrash2 size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </article>
    );
  };

  const renderUserCard = (u, accentClass, tagClass, tagLabel) => {
    const isBusy = busyUserId === u.id;
    const isApproved = u.approved !== false;
    const isAdminRole = u.role === 'admin';

    return (
      <article key={u.id} className={`adm__kcard ${accentClass}`}>
        <div className="adm__kcard-top">
          <div>
            <h4 className="adm__kcard-title">{u.name || 'Utilizator fără nume'}</h4>
            <span className={`adm__kcard-tag ${tagClass}`}>{tagLabel}</span>
          </div>
        </div>

        <div className="adm__kcard-meta">
          {u.email && (
            <span className="adm__kcard-meta-item">
              <FiMail size={13} aria-hidden="true" />
              {u.email}
            </span>
          )}
          {u.room && (
            <span className="adm__kcard-meta-item">
              <FiHome size={13} aria-hidden="true" />
              Cam. {u.room}
            </span>
          )}
          {u.phone && (
            <span className="adm__kcard-meta-item">
              <FiPhone size={13} aria-hidden="true" />
              {u.phone}
            </span>
          )}
        </div>

        <div className="adm__kcard-btns">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleToggleUserApproved(u)}
            className={`adm__kcard-btn ${isApproved ? 'adm__kcard-btn--warn' : 'adm__kcard-btn--mint'}`}
          >
            {!isApproved && <FiCheck size={14} aria-hidden="true" />}
            {isApproved ? 'Dezactivează' : 'Activează'}
          </button>
          {isApproved && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleToggleUserRole(u)}
              className="adm__kcard-btn adm__kcard-btn--ghost"
            >
              <FiShield size={13} aria-hidden="true" />
              {isAdminRole ? 'Scoate din admini' : 'Fă-l admin'}
            </button>
          )}
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              setStatus(null);
              setMovingUser(u);
            }}
            className="adm__kcard-btn adm__kcard-btn--ghost"
          >
            <FiRepeat size={13} aria-hidden="true" />
            Mută
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              setStatus(null);
              setDeleteError(null);
              setDeletingUser(u);
            }}
            className="adm__kcard-btn adm__kcard-btn--danger adm__kcard-btn--icon"
            aria-label="Șterge"
            title="Șterge definitiv"
          >
            <FiTrash2 size={13} aria-hidden="true" />
          </button>
        </div>
      </article>
    );
  };

  const selectSection = (sec, sub = null) => {
    setActiveSection(sec);
    if (sub) setBookingsSubFilter(sub);
    setMobileSidebarOpen(false);
  };

  const openMaintModalForMachine = (machineId = '') => {
    if (machineId) {
      setMaintMachineIds((prev) => (prev.includes(machineId) ? prev : [...prev, machineId]));
    }
    setActiveSection('machines');
    setMaintModalOpen(true);
  };

  // Grupare utilizatori pe 3 coloane Kanban
  const pendingUsersList = filteredUsers.filter((u) => u.approved === false);
  const standardUsersList = filteredUsers.filter((u) => u.approved !== false && u.role !== 'admin');
  const adminUsersList = filteredUsers.filter((u) => u.approved !== false && u.role === 'admin');

  // Grupare mașini pe 3 coloane Kanban
  const activeMachinesList = machines.filter((m) => m.enabled !== false);
  const disabledMachinesList = machines.filter((m) => m.enabled === false);

  const sectionTitles = {
    dashboard: 'Panou de control',
    bookings: 'Programări',
    machines: 'Mașini și mentenanță',
    users: 'Utilizatori și acces',
    settings: 'Setări',
  };

  return (
    <div className="adm">
      {/* Overlay mobil */}
      {mobileSidebarOpen && (
        <div
          className="adm__backdrop"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* SIDEBAR STÂNGA */}
      <aside className={`adm__sidebar ${mobileSidebarOpen ? 'adm__sidebar--open' : ''}`}>
        <div className="adm__brand">
          <Link to="/" className="adm__brand-link" aria-label="Pagina principală">
            <Logo className="adm__brand-svg" />
            <span className="adm__brand-name">Spălătorie</span>
          </Link>
          <button
            type="button"
            className="adm__sidebar-close"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Închide meniul"
          >
            <FiX size={20} />
          </button>
        </div>

        <div className="adm__workspace-box">
          <div className="adm__workspace-label">
            <span>Panou de administrare</span>
            <FiSliders size={14} aria-hidden="true" />
          </div>
        </div>

        {/* Navigare principală */}
        <nav className="adm__nav" aria-label="Meniu administrare">
          <button
            type="button"
            onClick={() => selectSection('dashboard')}
            className={`adm__nav-item ${activeSection === 'dashboard' ? 'adm__nav-item--active' : ''}`}
          >
            <span className="adm__nav-item-left">
              <FiGrid size={18} aria-hidden="true" />
              <span>Dashboard</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => selectSection('machines')}
            className={`adm__nav-item ${activeSection === 'machines' ? 'adm__nav-item--active' : ''}`}
          >
            <span className="adm__nav-item-left">
              <FiTool size={18} aria-hidden="true" />
              <span>Mașini și mentenanță</span>
            </span>
            <span className="adm__nav-badge">{machines.length}</span>
          </button>

          {/* Grup pliabil Programări */}
          <div className="adm__nav-group">
            <button
              type="button"
              onClick={() => {
                setActiveSection('bookings');
                setBookingsNavOpen((o) => !o);
              }}
              className={`adm__nav-group-head ${
                activeSection === 'bookings' ? 'adm__nav-group-head--active' : ''
              }`}
            >
              <span className="adm__nav-item-left">
                <FiCalendar size={18} aria-hidden="true" />
                <span>Programări</span>
              </span>
              {bookingsNavOpen ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}
            </button>

            {bookingsNavOpen && (
              <div className="adm__nav-sublist">
                <button
                  type="button"
                  onClick={() => selectSection('bookings', 'all')}
                  className={`adm__nav-subitem ${
                    activeSection === 'bookings' && bookingsSubFilter === 'all'
                      ? 'adm__nav-subitem--active'
                      : ''
                  }`}
                >
                  <span className="adm__shape adm__shape--circle-cyan" />
                  <span>Toate</span>
                  <span className="adm__nav-badge">{allBookings.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => selectSection('bookings', 'in_progress')}
                  className={`adm__nav-subitem ${
                    activeSection === 'bookings' && bookingsSubFilter === 'in_progress'
                      ? 'adm__nav-subitem--active'
                      : ''
                  }`}
                >
                  <span className="adm__shape adm__shape--circle-mint" />
                  <span>În desfășurare</span>
                  <span className="adm__nav-badge">{categorizedBookings.inProgress.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => selectSection('bookings', 'upcoming')}
                  className={`adm__nav-subitem ${
                    activeSection === 'bookings' && bookingsSubFilter === 'upcoming'
                      ? 'adm__nav-subitem--active'
                      : ''
                  }`}
                >
                  <span className="adm__shape adm__shape--triangle-purple" />
                  <span>Viitoare</span>
                  <span className="adm__nav-badge">{categorizedBookings.upcoming.length}</span>
                </button>

                <button
                  type="button"
                  onClick={() => selectSection('bookings', 'cancelled')}
                  className={`adm__nav-subitem ${
                    activeSection === 'bookings' && bookingsSubFilter === 'cancelled'
                      ? 'adm__nav-subitem--active'
                      : ''
                  }`}
                >
                  <span className="adm__shape adm__shape--square-red" />
                  <span>Anulate</span>
                  <span className="adm__nav-badge">{categorizedBookings.cancelled.length}</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => selectSection('users')}
            className={`adm__nav-item ${activeSection === 'users' ? 'adm__nav-item--active' : ''}`}
          >
            <span className="adm__nav-item-left">
              <FiUsers size={18} aria-hidden="true" />
              <span>Utilizatori</span>
            </span>
            {features.userList && <span className="adm__nav-badge">{users.length}</span>}
          </button>

          <button
            type="button"
            onClick={() => selectSection('settings')}
            className={`adm__nav-item ${activeSection === 'settings' ? 'adm__nav-item--active' : ''}`}
          >
            <span className="adm__nav-item-left">
              <FiSliders size={18} aria-hidden="true" />
              <span>Setări</span>
            </span>
            {dirty && <span className="adm__nav-dot" title="Modificări nesalvate" />}
          </button>
        </nav>

        {/* Card Program Spălătorie în stânga-jos */}
        <div className="adm__schedule-widget">
          <div className="adm__schedule-widget-time">
            <FiClock size={13} aria-hidden="true" />
            <span>
              {formatClock(activeDraft.openMinutes)} - {formatClock(activeDraft.closeMinutes)}
            </span>
          </div>
          <p className="adm__schedule-widget-title">Programul spălătoriei</p>
          <p className="adm__schedule-widget-sub">
            {totalSlots} intervale / zi · avans {activeDraft.maxAdvanceDays} zile
          </p>
          <div className="adm__schedule-widget-bar">
            <div
              className="adm__schedule-widget-fill"
              style={{
                width: `${Math.min(100, Math.round((totalSlots / 48) * 100))}%`,
              }}
            />
          </div>
        </div>

        {/* Profil administrator & buton întoarcere în aplicație */}
        <div className="adm__profile">
          <div className="adm__profile-avatar">
            <FiUser size={18} aria-hidden="true" />
          </div>
          <div className="adm__profile-info">
            <p className="adm__profile-name">{user?.name || 'Administrator'}</p>
            <p className="adm__profile-email">{user?.email || ''}</p>
          </div>
          <Link
            to="/"
            className="adm__profile-exit"
            title="Înapoi la pagina mașinilor"
            aria-label="Înapoi la pagina mașinilor"
          >
            <FiArrowLeft size={18} aria-hidden="true" />
          </Link>
        </div>
      </aside>

      {/* CONȚINUT PRINCIPAL DREAPTA */}
      <main className="adm__main">
        <ActingBanner />

        {/* Topbar */}
        <header className="adm__topbar">
          <div className="adm__topbar-left">
            <Link to="/" className="adm__mobile-brand" aria-label="Pagina principală">
              <Logo className="adm__mobile-logo" />
            </Link>
            <h1 className="adm__page-title">{sectionTitles[activeSection]}</h1>
          </div>

          <div className="adm__topbar-actions">
            {toggleTheme && (
              <div className="adm__theme-pill" role="group" aria-label="Comută tema">
                <button
                  type="button"
                  onClick={() => theme === 'dark' && toggleTheme()}
                  className={`adm__theme-pill-btn ${
                    theme !== 'dark' ? 'adm__theme-pill-btn--active' : ''
                  }`}
                  aria-label="Tema luminoasă"
                  title="Tema luminoasă"
                >
                  <FiSun size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => theme !== 'dark' && toggleTheme()}
                  className={`adm__theme-pill-btn ${
                    theme === 'dark' ? 'adm__theme-pill-btn--active' : ''
                  }`}
                  aria-label="Tema întunecată"
                  title="Tema întunecată"
                >
                  <FiMoon size={16} />
                </button>
              </div>
            )}
            <Link to="/" className="adm__back-link">
              <FiArrowLeft size={16} aria-hidden="true" />
              <span>Înapoi la aplicație</span>
            </Link>
          </div>
        </header>

        {/* Notificare status / eroare */}
        {(status || error) && (
          <div className="adm__alerts">
            {error && (
              <div className="adm__alert adm__alert--error">
                <FiAlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}
            {status && (
              <div className={`adm__alert adm__alert--${status.type}`} role="status">
                <span>
                  {status.type === 'ok' ? '✓ ' : ''}
                  {status.text}
                </span>
                <button
                  type="button"
                  onClick={() => setStatus(null)}
                  className="adm__alert-close"
                  aria-label="Închide notificarea"
                >
                  <FiX size={15} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            SECȚIUNEA 1: DASHBOARD (Statistici + Inele + Board Kanban)
            ============================================================ */}
        {activeSection === 'dashboard' && (
          <div className="adm__content">
            <div className="adm__hero-grid">
              <section className="adm__stats-card">
                <h2 className="adm__card-heading">Statistici spălătorie</h2>

                <div className="adm__stats-grid">
                  <div className="adm__stat-item">
                    <div className="adm__stat-top">
                      <span className="adm__stat-circle adm__stat-circle--cyan">
                        <FiCalendar size={18} />
                      </span>
                      <strong className="adm__stat-num">{stats.recentTotal}</strong>
                    </div>
                    <div className="adm__stat-info">
                      <p className="adm__stat-value">{stats.recentTotal} programări</p>
                      <p className="adm__stat-sub">Programări (7 zile)</p>
                    </div>
                  </div>

                  <div className="adm__stat-item">
                    <div className="adm__stat-top">
                      <span className="adm__stat-circle adm__stat-circle--purple">
                        <FiCheck size={18} />
                      </span>
                      <strong className="adm__stat-num">{stats.recentDone}</strong>
                    </div>
                    <div className="adm__stat-info">
                      <p className="adm__stat-value">{stats.recentDone} finalizate</p>
                      <p className="adm__stat-sub">Finalizate (7 zile)</p>
                    </div>
                  </div>

                  <div className="adm__stat-item">
                    <div className="adm__stat-top">
                      <span className="adm__stat-circle adm__stat-circle--mint">
                        <FiTool size={18} />
                      </span>
                      <strong className="adm__stat-num">
                        {features.maintenanceList ? stats.maintCount : machines.length}
                      </strong>
                    </div>
                    <div className="adm__stat-info">
                      <p className="adm__stat-value">
                        {features.maintenanceList ? `${stats.maintCount} mentenanțe` : `${machines.length} aparate`}
                      </p>
                      <p className="adm__stat-sub">
                        {features.maintenanceList ? 'Intervale de mentenanță' : 'Aparate active'}
                      </p>
                    </div>
                  </div>

                  <div className="adm__stat-item">
                    <div className="adm__stat-top">
                      <span className="adm__stat-circle adm__stat-circle--pink">
                        <FiPlus size={18} />
                      </span>
                      <strong className="adm__stat-num">{stats.pendingUsers}</strong>
                    </div>
                    <div className="adm__stat-info">
                      <p className="adm__stat-value">{stats.pendingUsers} conturi</p>
                      <p className="adm__stat-sub">Conturi în așteptare</p>
                    </div>
                  </div>
                </div>
              </section>

              <section className="adm__progress-card">
                <h2 className="adm__card-heading">Disponibilitate sistem</h2>

                <div className="adm__progress-body">
                  <ul className="adm__progress-legend">
                    {stats.rings.map((ring) => (
                      <li key={ring.label} className="adm__progress-legend-item">
                        <span className="adm__progress-legend-label">
                          <span
                            className="adm__progress-dot"
                            style={{ backgroundColor: ring.color }}
                          />
                          {ring.label}
                        </span>
                        <strong className="adm__progress-legend-val">{ring.percent}%</strong>
                      </li>
                    ))}
                  </ul>

                  <ConcentricRings items={stats.rings} />
                </div>
              </section>
            </div>

            {/* Consumul de emailuri Gmail al căminului (vezi EmailUsageCard.jsx) */}
            <EmailUsageCard />

            {/* Selector mobil */}
            <div className="adm__mobile-section-bar">
              <h2 className="adm__mobile-section-title">Programări</h2>
              <div className="adm__mobile-seg" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={dashMobileCol === 'upcoming'}
                  onClick={() => setDashMobileCol('upcoming')}
                  className={`adm__mobile-seg-btn ${
                    dashMobileCol === 'upcoming' ? 'adm__mobile-seg-btn--active' : ''
                  }`}
                >
                  Viitoare ({categorizedBookings.upcoming.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={dashMobileCol === 'in_progress'}
                  onClick={() => setDashMobileCol('in_progress')}
                  className={`adm__mobile-seg-btn ${
                    dashMobileCol === 'in_progress' ? 'adm__mobile-seg-btn--active' : ''
                  }`}
                >
                  În curs ({categorizedBookings.inProgress.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={dashMobileCol === 'completed'}
                  onClick={() => setDashMobileCol('completed')}
                  className={`adm__mobile-seg-btn ${
                    dashMobileCol === 'completed' ? 'adm__mobile-seg-btn--active' : ''
                  }`}
                >
                  Final ({categorizedBookings.completed.length})
                </button>
              </div>
            </div>

            {/* Board Kanban pe 3 coloane */}
            <div className="adm__kanban">
              <div
                className={`adm__kanban-col ${
                  dashMobileCol !== 'upcoming' ? 'adm__kanban-col--mobile-hidden' : ''
                }`}
              >
                <div className="adm__kanban-head">
                  <span className="adm__shape adm__shape--triangle-purple" />
                  <h3 className="adm__kanban-title">Viitoare</h3>
                  <span className="adm__kanban-count">{categorizedBookings.upcoming.length}</span>
                </div>

                <div className="adm__kanban-list">
                  {categorizedBookings.upcoming.length === 0 ? (
                    <div className="adm__kanban-empty">Nicio programare viitoare.</div>
                  ) : (
                    categorizedBookings.upcoming
                      .slice(0, 6)
                      .map((b) => renderBookingCard(b, 'adm__kcard--purple'))
                  )}
                </div>
              </div>

              <div
                className={`adm__kanban-col ${
                  dashMobileCol !== 'in_progress' ? 'adm__kanban-col--mobile-hidden' : ''
                }`}
              >
                <div className="adm__kanban-head">
                  <span className="adm__shape adm__shape--circle-cyan" />
                  <h3 className="adm__kanban-title">În desfășurare</h3>
                  <span className="adm__kanban-count">{categorizedBookings.inProgress.length}</span>
                </div>

                <div className="adm__kanban-list">
                  {categorizedBookings.inProgress.length === 0 ? (
                    <div className="adm__kanban-empty">Nicio mașină nu rulează în acest moment.</div>
                  ) : (
                    categorizedBookings.inProgress
                      .slice(0, 6)
                      .map((b) => renderBookingCard(b, 'adm__kcard--cyan'))
                  )}
                </div>
              </div>

              <div
                className={`adm__kanban-col ${
                  dashMobileCol !== 'completed' ? 'adm__kanban-col--mobile-hidden' : ''
                }`}
              >
                <div className="adm__kanban-head">
                  <span className="adm__shape adm__shape--star-mint" />
                  <h3 className="adm__kanban-title">Finalizate</h3>
                  <span className="adm__kanban-count">{categorizedBookings.completed.length}</span>
                </div>

                <div className="adm__kanban-list">
                  {categorizedBookings.completed.length === 0 ? (
                    <div className="adm__kanban-empty">Nicio programare finalizată recent.</div>
                  ) : (
                    categorizedBookings.completed
                      .slice(0, 6)
                      .map((b) => renderBookingCard(b, 'adm__kcard--mint'))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            SECȚIUNEA 2: PROGRAMĂRI (Filtre + Căutare + Kanban / Listă)
            ============================================================ */}
        {activeSection === 'bookings' && (
          <div className="adm__content">
            <div className="adm__toolbar">
              <div className="adm__search-box">
                <FiSearch size={16} className="adm__search-icon" />
                <input
                  type="text"
                  placeholder="Caută programare (nume, cameră, mașină, dată, motiv)..."
                  value={bookingSearch}
                  onChange={(e) => setBookingSearch(e.target.value)}
                  className="adm__search-input"
                />
              </div>

              <div className="adm__filter-pills">
                {[
                  { id: 'all', label: 'Toate', count: allBookings.length },
                  { id: 'in_progress', label: 'În curs', count: categorizedBookings.inProgress.length },
                  { id: 'upcoming', label: 'Viitoare', count: categorizedBookings.upcoming.length },
                  { id: 'cancelled', label: 'Anulate', count: categorizedBookings.cancelled.length },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBookingsSubFilter(tab.id)}
                    className={`adm__pill ${bookingsSubFilter === tab.id ? 'adm__pill--active' : ''}`}
                  >
                    <span>{tab.label}</span>
                    <span className="adm__pill-count">{tab.count}</span>
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => setOnlyConsecutive((v) => !v)}
                  className={`adm__pill ${onlyConsecutive ? 'adm__pill--active' : ''}`}
                >
                  <span>Consecutive</span>
                  <span className="adm__pill-count">{consecutiveIds.size}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSortDesc((d) => !d)}
                  className="adm__pill"
                  title="Schimbă ordinea cronologică"
                >
                  Data {sortDesc ? '↓' : '↑'}
                </button>
              </div>
            </div>

            {bookingsSubFilter === 'all' && !bookingSearch.trim() && !onlyConsecutive ? (
              <div className="adm__kanban">
                <div className="adm__kanban-col">
                  <div className="adm__kanban-head">
                    <span className="adm__shape adm__shape--triangle-purple" />
                    <h3 className="adm__kanban-title">Viitoare</h3>
                    <span className="adm__kanban-count">{categorizedBookings.upcoming.length}</span>
                  </div>
                  <div className="adm__kanban-list">
                    {categorizedBookings.upcoming.length === 0 ? (
                      <div className="adm__kanban-empty">Nicio programare viitoare.</div>
                    ) : (
                      categorizedBookings.upcoming.map((b) =>
                        renderBookingCard(b, 'adm__kcard--purple')
                      )
                    )}
                  </div>
                </div>

                <div className="adm__kanban-col">
                  <div className="adm__kanban-head">
                    <span className="adm__shape adm__shape--circle-cyan" />
                    <h3 className="adm__kanban-title">În desfășurare</h3>
                    <span className="adm__kanban-count">{categorizedBookings.inProgress.length}</span>
                  </div>
                  <div className="adm__kanban-list">
                    {categorizedBookings.inProgress.length === 0 ? (
                      <div className="adm__kanban-empty">Nicio programare în desfășurare.</div>
                    ) : (
                      categorizedBookings.inProgress.map((b) =>
                        renderBookingCard(b, 'adm__kcard--cyan')
                      )
                    )}
                  </div>
                </div>

                <div className="adm__kanban-col">
                  <div className="adm__kanban-head">
                    <span className="adm__shape adm__shape--star-mint" />
                    <h3 className="adm__kanban-title">Finalizate și anulate</h3>
                    <span className="adm__kanban-count">
                      {categorizedBookings.completed.length + categorizedBookings.cancelled.length}
                    </span>
                  </div>
                  <div className="adm__kanban-list">
                    {categorizedBookings.completed.length === 0 &&
                    categorizedBookings.cancelled.length === 0 ? (
                      <div className="adm__kanban-empty">Nicio programare în istoric.</div>
                    ) : (
                      [...categorizedBookings.completed, ...categorizedBookings.cancelled].map(
                        (b) => renderBookingCard(b, 'adm__kcard--mint')
                      )
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="adm__cards-grid">
                {filteredBookings.length === 0 ? (
                  <div className="adm__kanban-empty">
                    Nu există programări care să corespundă criteriilor selectate.
                  </div>
                ) : (
                  filteredBookings.map((b) => renderBookingCard(b, 'adm__kcard--cyan'))
                )}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            SECȚIUNEA 3: MAȘINI & MENTENANȚĂ
            ============================================================ */}
        {activeSection === 'machines' && (
          <div className="adm__content">
            {/* Formular pliabil pentru adăugare mentenanță */}
            {features.maintenance && maintModalOpen && (
              <section className="adm__panel-card">
                <div className="adm__panel-card-head">
                  <h3 className="adm__card-heading">Adaugă interval de mentenanță</h3>
                  <button
                    type="button"
                    onClick={() => setMaintModalOpen(false)}
                    className="adm__icon-btn"
                    aria-label="Închide formularul"
                  >
                    <FiX size={18} />
                  </button>
                </div>

                <div className="adm__two-cols">
                  <div className="adm__field">
                    <label htmlFor="maint-start-date" className="adm__label">
                      DATA START
                    </label>
                    <input
                      id="maint-start-date"
                      type="date"
                      value={maintStartDate}
                      onChange={(e) => {
                        setMaintStartDate(e.target.value);
                        if (maintEndDate && e.target.value && maintEndDate < e.target.value) {
                          setMaintEndDate(e.target.value);
                        }
                      }}
                      className="adm__input"
                    />
                  </div>

                  <div className="adm__field">
                    <label htmlFor="maint-end-date" className="adm__label">
                      DATA SFÂRȘIT (OPȚIONAL)
                    </label>
                    <input
                      id="maint-end-date"
                      type="date"
                      min={maintStartDate || undefined}
                      value={maintEndDate}
                      onChange={(e) => setMaintEndDate(e.target.value)}
                      className="adm__input"
                    />
                  </div>
                </div>

                <div className="adm__maint-slots-bar">
                  <span className="adm__maint-slots-label">Aparate afectate:</span>
                </div>

                <div className="adm__maint-slots-grid">
                  {machines.map((m) => {
                    const selected = maintMachineIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setMaintMachineIds((prev) =>
                            prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                          )
                        }
                        className={`adm__maint-slot ${selected ? 'adm__maint-slot--selected' : ''}`}
                      >
                        {m.id}
                      </button>
                    );
                  })}
                </div>

                <div className="adm__maint-slots-bar">
                  <span className="adm__maint-slots-label">
                    Alege intervalul orar:
                  </span>
                  <button
                    type="button"
                    onClick={handleSelectAllMaintSlots}
                    className="adm__pill"
                  >
                    {allMaintSelected ? 'Deselectează tot' : 'Selectează toată ziua'}
                  </button>
                </div>

                <p className="adm__maint-hint">
                  {!maintRange
                    ? 'Apasă ora de început, apoi ora de final.'
                    : `Interval ales: ${formatClock(maintRange.startMinutes)} – ${formatClock(maintRange.endMinutes)}${
                      maintSelectedTimes.length === 1 ? '. Apasă altă oră ca să îl extinzi.' : ''
                    }`}
                </p>

                <div className="adm__maint-slots-grid">
                  {maintTimeOptions.map((m) => {
                    const selected = maintSelectedTimes.includes(m);
                    return (
                      <button
                        key={m}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleMaintTime(m)}
                        className={`adm__maint-slot ${selected ? 'adm__maint-slot--selected' : ''}`}
                      >
                        {formatClock(m)}
                      </button>
                    );
                  })}
                </div>

                <div className="adm__field">
                  <label htmlFor="maint-motiv" className="adm__label">
                    MOTIV (6–500 CARACTERE)
                  </label>
                  <textarea
                    id="maint-motiv"
                    rows={3}
                    maxLength={500}
                    value={maintMotiv}
                    onChange={(e) => setMaintMotiv(e.target.value)}
                    placeholder="De exemplu: înlocuirea pompei de evacuare"
                    className="adm__input adm__textarea"
                  />
                </div>

                <label className="adm__checkbox-label">
                  <input
                    type="checkbox"
                    checked={maintSendEmail}
                    onChange={(e) => setMaintSendEmail(e.target.checked)}
                  />
                  <span>Anunță pe email toți studenții aprobați din cămin</span>
                </label>

                <div className="adm__panel-card-foot">
                  <button
                    type="button"
                    onClick={() => setMaintModalOpen(false)}
                    className="adm__btn adm__btn--ghost"
                  >
                    Anulează
                  </button>
                  <button
                    type="button"
                    onClick={handleAddMaintenance}
                    disabled={
                      addingMaint ||
                      maintMachineIds.length === 0 ||
                      !maintStartDate ||
                      maintSelectedTimes.length === 0
                    }
                    className="adm__btn adm__btn--primary"
                  >
                    {addingMaint ? 'Se adaugă...' : 'Salvează mentenanța'}
                  </button>
                </div>
              </section>
            )}

            {/* Selector mobil */}
            <div className="adm__mobile-section-bar">
              <h2 className="adm__mobile-section-title">Echipamente</h2>
              <div className="adm__mobile-seg" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={machinesMobileCol === 'active'}
                  onClick={() => setMachinesMobileCol('active')}
                  className={`adm__mobile-seg-btn ${
                    machinesMobileCol === 'active' ? 'adm__mobile-seg-btn--active' : ''
                  }`}
                >
                  Active ({activeMachinesList.length})
                </button>
                {features.maintenance && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={machinesMobileCol === 'maint'}
                    onClick={() => setMachinesMobileCol('maint')}
                    className={`adm__mobile-seg-btn ${
                      machinesMobileCol === 'maint' ? 'adm__mobile-seg-btn--active' : ''
                    }`}
                  >
                    Mentenanță ({maintenances.length})
                  </button>
                )}
                <button
                  type="button"
                  role="tab"
                  aria-selected={machinesMobileCol === 'stopped'}
                  onClick={() => setMachinesMobileCol('stopped')}
                  className={`adm__mobile-seg-btn ${
                    machinesMobileCol === 'stopped' ? 'adm__mobile-seg-btn--active' : ''
                  }`}
                >
                  Oprite ({disabledMachinesList.length})
                </button>
              </div>
            </div>

            <div className="adm__kanban">
              {/* Coloana 1: Echipamente Active */}
              <div
                className={`adm__kanban-col ${
                  machinesMobileCol !== 'active' ? 'adm__kanban-col--mobile-hidden' : ''
                }`}
              >
                <div className="adm__kanban-head">
                  <span className="adm__shape adm__shape--circle-mint" />
                  <h3 className="adm__kanban-title">Mașini active</h3>
                  <span className="adm__kanban-count">{activeMachinesList.length}</span>
                </div>

                <div className="adm__kanban-list">
                  {activeMachinesList.length === 0 ? (
                    <div className="adm__kanban-empty">Nicio mașină activă.</div>
                  ) : (
                    activeMachinesList.map((m) => {
                      const isDryer = m.type === 'dryer';
                      return (
                        <article key={m.id} className="adm__kcard adm__kcard--mint">
                          <div className="adm__kcard-top">
                            <div className="adm__kcard-machine-head">
                              <span className="adm__kcard-icon">
                                <MachineIcon type={m.type} size={20} />
                              </span>
                              <div>
                                <h4 className="adm__kcard-title">{m.name}</h4>
                                <span
                                  className={`adm__kcard-tag ${
                                    isDryer ? 'adm__kcard-tag--pink' : 'adm__kcard-tag--cyan'
                                  }`}
                                >
                                  {isDryer ? 'Uscător' : 'Mașină de spălat'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <p className="adm__kcard-desc">
                            Disponibilă în calendarul de rezervări pentru toți studenții.
                          </p>

                          {(features.machineToggle || features.maintenance) && (
                            <div className="adm__kcard-btns">
                              {features.machineToggle && (
                                <button
                                  type="button"
                                  disabled={togglingMachineId === m.id}
                                  onClick={() => handleToggleMachine(m)}
                                  className="adm__kcard-btn adm__kcard-btn--warn"
                                >
                                  Dezactivează {isDryer ? 'uscătorul' : 'mașina'}
                                </button>
                              )}
                              {features.maintenance && (
                                <button
                                  type="button"
                                  onClick={() => openMaintModalForMachine(m.id)}
                                  className="adm__kcard-btn adm__kcard-btn--ghost"
                                >
                                  <FiTool size={13} />
                                  Mentenanță
                                </button>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Coloana 2: Intervale Mentenanță */}
              {features.maintenance && (
                <div
                  className={`adm__kanban-col ${
                    machinesMobileCol !== 'maint' ? 'adm__kanban-col--mobile-hidden' : ''
                  }`}
                >
                  <div className="adm__kanban-head">
                    <span className="adm__shape adm__shape--triangle-purple" />
                    <h3 className="adm__kanban-title">Intervale de mentenanță</h3>
                    {features.maintenanceList && (
                      <span className="adm__kanban-count">{maintenances.length}</span>
                    )}
                  </div>

                  <div className="adm__kanban-list">
                    {/* butonul de adăugare stă primul în grilă, de mărimea unui card */}
                    <button
                      type="button"
                      onClick={() => setMaintModalOpen((o) => !o)}
                      className="adm__kanban-add"
                    >
                      <FiPlus size={16} aria-hidden="true" />
                      <span>Adaugă interval de mentenanță</span>
                    </button>
                    {!features.maintenanceList ? (
                      <div className="adm__kanban-empty">
                        Poți adăuga intervale de mentenanță din butonul de mai sus. Programările noi peste interval vor fi blocate automat.
                      </div>
                    ) : maintenances.length === 0 ? (
                      <div className="adm__kanban-empty">
                        Nu există intervale de mentenanță. Apasă pe + pentru a adăuga.
                      </div>
                    ) : (
                      maintenances.map((item) => {
                        /* O mentenanță poate cuprinde mai multe aparate (ex. M1 și U2), deci le afișăm pe toate,
                           cu numele lor din listă când îl avem, altfel cu id-ul. */
                        const machineNames = item.machineIds
                          .map((id) => machinesMap[id]?.name ?? id)
                          .join(', ');
                        return (
                          <article key={item.id} className="adm__kcard adm__kcard--purple">
                            <div className="adm__kcard-top">
                              <div>
                                <h4 className="adm__kcard-title">{machineNames}</h4>
                                <span className="adm__kcard-tag adm__kcard-tag--purple">
                                  Mentenanță programată
                                </span>
                              </div>
                              <button
                                type="button"
                                disabled={deletingMaintId === item.id}
                                onClick={() => setMaintToDelete(item)}
                                className="adm__kcard-btn adm__kcard-btn--danger adm__kcard-btn--icon"
                                aria-label="Șterge"
                                title="Șterge definitiv"
                              >
                                <FiTrash2 size={13} />
                              </button>
                            </div>

                            <p className="adm__kcard-desc">
                              Perioada: <strong>{formatMaintDateRange(item.startDate, item.endDate)}</strong>
                            </p>

                            <div className="adm__kcard-meta">
                              <span className="adm__kcard-meta-item">
                                <FiClock size={14} />
                                {formatClock(item.startMinutes)} – {formatClock(item.endMinutes)}
                              </span>
                            </div>

                            {item.reason && (
                              <p className="adm__kcard-desc">
                                Motiv: <strong>{item.reason}</strong>
                              </p>
                            )}
                          </article>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* Coloana 3: Mașini Dezactivate / Oprite */}
              <div
                className={`adm__kanban-col ${
                  machinesMobileCol !== 'stopped' ? 'adm__kanban-col--mobile-hidden' : ''
                }`}
              >
                <div className="adm__kanban-head">
                  <span className="adm__shape adm__shape--square-red" />
                  <h3 className="adm__kanban-title">Mașini oprite</h3>
                  <span className="adm__kanban-count">{disabledMachinesList.length}</span>
                </div>

                <div className="adm__kanban-list">
                  {disabledMachinesList.length === 0 ? (
                    <div className="adm__kanban-empty">
                      Toate mașinile sunt funcționale în acest moment.
                    </div>
                  ) : (
                    disabledMachinesList.map((m) => (
                      <article key={m.id} className="adm__kcard adm__kcard--stopped">
                        <div className="adm__kcard-top">
                          <div className="adm__kcard-machine-head">
                            <span className="adm__kcard-icon">
                              <MachineIcon type={m.type} size={20} />
                            </span>
                            <div>
                              <h4 className="adm__kcard-title">{m.name}</h4>
                              <span className="adm__kcard-tag adm__kcard-tag--red">
                                Dezactivată
                              </span>
                            </div>
                          </div>
                        </div>

                        <p className="adm__kcard-desc">
                          Oprită temporar. Nu se pot efectua rezervări noi pe această mașină.
                        </p>

                        {(features.machineToggle || features.maintenance) && (
                          <div className="adm__kcard-btns">
                            {features.machineToggle && (
                              <button
                                type="button"
                                disabled={togglingMachineId === m.id}
                                onClick={() => handleToggleMachine(m)}
                                className="adm__kcard-btn adm__kcard-btn--mint"
                              >
                                <FiCheck size={14} />
                                Activează {m.type === 'dryer' ? 'uscătorul' : 'mașina'}
                              </button>
                            )}
                            {features.maintenance && (
                              <button
                                type="button"
                                onClick={() => openMaintModalForMachine(m.id)}
                                className="adm__kcard-btn adm__kcard-btn--ghost"
                              >
                                <FiTool size={13} />
                                Mentenanță
                              </button>
                            )}
                          </div>
                        )}
                      </article>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            SECȚIUNEA 4: UTILIZATORI (Kanban 3 coloane / fallback email)
            ============================================================ */}
        {activeSection === 'users' && (
          <div className="adm__content">
            {!features.userList ? (
              <section className="adm__panel-card">
                <h3 className="adm__card-heading">Gestionare rapidă după email</h3>
                <p className="adm__card-sub">
                  Aprobă, dezactivează sau schimbă rolul unui utilizator din căminul tău după adresa de email.
                </p>
                <div className="adm__field">
                  <input
                    type="email"
                    placeholder="email@exemplu.ro"
                    value={userEmail}
                    onChange={(e) => setUserEmail(e.target.value)}
                    className="adm__input"
                    aria-label="Emailul utilizatorului"
                  />
                </div>
                <div className="adm__kcard-btns">
                  <button
                    type="button"
                    disabled={!userEmailValid || Boolean(busyUserId)}
                    onClick={() => handleUserByEmail('approve')}
                    className="adm__kcard-btn adm__kcard-btn--mint"
                  >
                    Aprobă
                  </button>
                  <button
                    type="button"
                    disabled={!userEmailValid || Boolean(busyUserId)}
                    onClick={() => handleUserByEmail('disable')}
                    className="adm__kcard-btn adm__kcard-btn--warn"
                  >
                    Dezactivează
                  </button>
                  <button
                    type="button"
                    disabled={!userEmailValid || Boolean(busyUserId)}
                    onClick={() => handleUserByEmail('admin')}
                    className="adm__kcard-btn adm__kcard-btn--ghost"
                  >
                    Fă admin
                  </button>
                  <button
                    type="button"
                    disabled={!userEmailValid || Boolean(busyUserId)}
                    onClick={() => handleUserByEmail('user')}
                    className="adm__kcard-btn adm__kcard-btn--warn"
                  >
                    Fă user
                  </button>
                </div>
              </section>
            ) : (
              <>
                <div className="adm__toolbar">
                  <div className="adm__search-box">
                    <FiSearch size={16} className="adm__search-icon" />
                    <input
                      type="text"
                      placeholder="Caută utilizator după nume, email, cameră sau telefon..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="adm__search-input"
                    />
                  </div>
                </div>

                {/* Selector mobil pentru Utilizatori */}
                <div className="adm__mobile-section-bar">
                  <h2 className="adm__mobile-section-title">Conturi</h2>
                  <div className="adm__mobile-seg" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={usersMobileCol === 'pending'}
                      onClick={() => setUsersMobileCol('pending')}
                      className={`adm__mobile-seg-btn ${
                        usersMobileCol === 'pending' ? 'adm__mobile-seg-btn--active' : ''
                      }`}
                    >
                      Așteptare ({pendingUsersList.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={usersMobileCol === 'active'}
                      onClick={() => setUsersMobileCol('active')}
                      className={`adm__mobile-seg-btn ${
                        usersMobileCol === 'active' ? 'adm__mobile-seg-btn--active' : ''
                      }`}
                    >
                      Locatari ({standardUsersList.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={usersMobileCol === 'admins'}
                      onClick={() => setUsersMobileCol('admins')}
                      className={`adm__mobile-seg-btn ${
                        usersMobileCol === 'admins' ? 'adm__mobile-seg-btn--active' : ''
                      }`}
                    >
                      Admini ({adminUsersList.length})
                    </button>
                  </div>
                </div>

                <div className="adm__kanban">
                  {/* Coloana 1: În așteptare / Dezactivați */}
                  <div
                    className={`adm__kanban-col ${
                      usersMobileCol !== 'pending' ? 'adm__kanban-col--mobile-hidden' : ''
                    }`}
                  >
                    <div className="adm__kanban-head">
                      <span className="adm__shape adm__shape--triangle-purple" />
                      <h3 className="adm__kanban-title">Conturi Dezactivate / În așteptare</h3>
                      <span className="adm__kanban-count">{pendingUsersList.length}</span>
                    </div>

                    <div className="adm__kanban-list">
                      {pendingUsersList.length === 0 ? (
                        <div className="adm__kanban-empty">Niciun cont dezactivat.</div>
                      ) : (
                        pendingUsersList.map((u) =>
                          renderUserCard(u, 'adm__kcard--purple', 'adm__kcard-tag--red', 'Așteaptă activarea')
                        )
                      )}
                    </div>
                  </div>

                  {/* Coloana 2: Utilizatori Activi */}
                  <div
                    className={`adm__kanban-col ${
                      usersMobileCol !== 'active' ? 'adm__kanban-col--mobile-hidden' : ''
                    }`}
                  >
                    <div className="adm__kanban-head">
                      <span className="adm__shape adm__shape--circle-cyan" />
                      <h3 className="adm__kanban-title">Locatari activi</h3>
                      <span className="adm__kanban-count">{standardUsersList.length}</span>
                    </div>

                    <div className="adm__kanban-list">
                      {standardUsersList.length === 0 ? (
                        <div className="adm__kanban-empty">Niciun utilizator activ găsit.</div>
                      ) : (
                        standardUsersList.map((u) =>
                          renderUserCard(u, 'adm__kcard--cyan', 'adm__kcard-tag--cyan', 'Locatar aprobat')
                        )
                      )}
                    </div>
                  </div>

                  {/* Coloana 3: Administratori */}
                  <div
                    className={`adm__kanban-col ${
                      usersMobileCol !== 'admins' ? 'adm__kanban-col--mobile-hidden' : ''
                    }`}
                  >
                    <div className="adm__kanban-head">
                      <span className="adm__shape adm__shape--star-mint" />
                      <h3 className="adm__kanban-title">Administratori</h3>
                      <span className="adm__kanban-count">{adminUsersList.length}</span>
                    </div>

                    <div className="adm__kanban-list">
                      {adminUsersList.length === 0 ? (
                        <div className="adm__kanban-empty">Niciun administrator găsit.</div>
                      ) : (
                        adminUsersList.map((u) =>
                          renderUserCard(u, 'adm__kcard--mint', 'adm__kcard-tag--mint', 'Administrator')
                        )
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ============================================================
            SECȚIUNEA 5: SETĂRI (Program, Limite, Capacitate, Date Cămin)
            ============================================================ */}
        {activeSection === 'settings' && (
          <div className="adm__content">
            <div className="adm__settings-grid">
              {/* Card 1: Reguli generale de disponibilitate */}
              <section className="adm__panel-card">
                <h3 className="adm__card-heading">Reguli de programare</h3>
                <p className="adm__card-sub">
                  Controlează fereastra de rezervare în avans{features.blockPastSlotsToggle ? ' și restricțiile orare' : ''}.
                </p>

                {features.blockPastSlotsToggle && (
                  <div className="adm__setting-row">
                    <div className="adm__setting-info">
                      <FiClock size={20} className="adm__setting-icon" />
                      <div>
                        <p className="adm__setting-name">Blocare ore trecute</p>
                        <p className="adm__setting-desc">
                          {activeDraft.blockPastSlots
                            ? 'Intervalele din trecut sunt blocate'
                            : 'Se pot selecta și ore din trecut'}
                        </p>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={activeDraft.blockPastSlots}
                      disabled={saving}
                      label="Comută blocarea orelor trecute"
                      onChange={handleToggleBlockPast}
                    />
                  </div>
                )}

                <div className="adm__setting-row">
                  <div className="adm__setting-info">
                    <FiCalendar size={20} className="adm__setting-icon" />
                    <div>
                      <p className="adm__setting-name">Zile maxime în avans</p>
                      <p className="adm__setting-desc">Deschis până pe {maxDateLabel}</p>
                    </div>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    aria-label="Zile maxime de programare în avans"
                    value={activeDraft.maxAdvanceDays}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      patch({
                        maxAdvanceDays: Number.isNaN(val) ? 1 : Math.max(1, Math.min(90, val)),
                      });
                    }}
                    className="adm__number-input"
                  />
                </div>
              </section>

              {/* Card 2: Program de funcționare */}
              <section className="adm__panel-card">
                <h3 className="adm__card-heading">Program de rezervare</h3>
                <p className="adm__card-sub">
                  Intervalul orar în care se pot face rezervări, din 30 în 30 de minute.
                </p>

                <div className="adm__two-cols">
                  <div className="adm__field">
                    <label htmlFor="admin-open" className="adm__label">
                      DESCHIDERE
                    </label>
                    <select
                      id="admin-open"
                      className="adm__select"
                      value={activeDraft.openMinutes}
                      onChange={(e) => patch({ openMinutes: Number(e.target.value) })}
                    >
                      {OPEN_OPTIONS.map((m) => (
                        <option key={m} value={m} disabled={m >= activeDraft.closeMinutes}>
                          {formatClock(m)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="adm__field">
                    <label htmlFor="admin-close" className="adm__label">
                      ÎNCHIDERE
                    </label>
                    <select
                      id="admin-close"
                      className="adm__select"
                      value={activeDraft.closeMinutes}
                      onChange={(e) => patch({ closeMinutes: Number(e.target.value) })}
                    >
                      {CLOSE_OPTIONS.map((m) => (
                        <option key={m} value={m} disabled={m <= activeDraft.openMinutes}>
                          {formatClock(m)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <p className="adm__summary-badge">
                  {formatClock(activeDraft.openMinutes)} – {formatClock(activeDraft.closeMinutes)} ·{' '}
                  <strong>{totalSlots} intervale pe zi</strong>
                </p>
              </section>

              {/* Card 3: Număr de mașini și uscătoare */}
              <section className="adm__panel-card">
                <h3 className="adm__card-heading">Număr de mașini și uscătoare</h3>
                <p className="adm__card-sub">
                  Configurează câte echipamente sunt instalate în spălătoria căminului.
                </p>

                <div className="adm__two-cols">
                  <div className="adm__stepper-box">
                    <div className="adm__stepper-head">
                      <MachineIcon type="washer" size={18} />
                      <span>Mașini de spălat</span>
                    </div>
                    <div className="adm__stepper">
                      <button
                        type="button"
                        className="adm__step-btn"
                        aria-label="Scade numărul de mașini de spălat"
                        disabled={activeWasherCount <= 1}
                        onClick={() => {
                          setStatus(null);
                          setWasherCountDraft(Math.max(1, activeWasherCount - 1));
                        }}
                      >
                        <FiMinus size={18} />
                      </button>
                      <div className="adm__stepper-val" aria-live="polite">
                        <strong>{activeWasherCount}</strong>
                        <span>{activeWasherCount === 1 ? 'mașină' : 'mașini'}</span>
                      </div>
                      <button
                        type="button"
                        className="adm__step-btn"
                        aria-label="Crește numărul de mașini de spălat"
                        disabled={activeWasherCount >= MAX_MACHINES}
                        onClick={() => {
                          setStatus(null);
                          setWasherCountDraft(Math.min(MAX_MACHINES, activeWasherCount + 1));
                        }}
                      >
                        <FiPlus size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="adm__stepper-box">
                    <div className="adm__stepper-head">
                      <MachineIcon type="dryer" size={18} />
                      <span>Uscătoare</span>
                    </div>
                    <div className="adm__stepper">
                      <button
                        type="button"
                        className="adm__step-btn"
                        aria-label="Scade numărul de uscătoare"
                        disabled={activeDryerCount <= 0}
                        onClick={() => {
                          setStatus(null);
                          setDryerCountDraft(Math.max(0, activeDryerCount - 1));
                        }}
                      >
                        <FiMinus size={18} />
                      </button>
                      <div className="adm__stepper-val" aria-live="polite">
                        <strong>{activeDryerCount}</strong>
                        <span>{activeDryerCount === 1 ? 'uscător' : 'uscătoare'}</span>
                      </div>
                      <button
                        type="button"
                        className="adm__step-btn"
                        aria-label="Crește numărul de uscătoare"
                        disabled={activeDryerCount >= MAX_MACHINES}
                        onClick={() => {
                          setStatus(null);
                          setDryerCountDraft(Math.min(MAX_MACHINES, activeDryerCount + 1));
                        }}
                      >
                        <FiPlus size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* Card 4: Limită zilnică per utilizator (mașini de spălat) */}
              <section className="adm__panel-card">
                <h3 className="adm__card-heading">Număr maxim de intervale pe zi</h3>
                <p className="adm__card-sub">
                  Câte intervale de {SLOT_MINUTES} de minute poate rezerva un student într-o zi, la mașinile de spălat. Uscătoarele nu au limită.
                </p>

                <div className="adm__stepper-box">
                  <div className="adm__stepper-head">
                    <MachineIcon type="washer" size={18} />
                    <span>Limită Spălare / Zi</span>
                  </div>
                  <div className="adm__stepper">
                    <button
                      type="button"
                      className="adm__step-btn"
                      aria-label="Scade numărul maxim de intervale"
                      disabled={activeDraft.maxSlots <= 1}
                      onClick={() => patch({ maxSlots: activeDraft.maxSlots - 1 })}
                    >
                      <FiMinus size={18} />
                    </button>
                    <div className="adm__stepper-val" aria-live="polite">
                      <strong>{formatDuration(activeDraft.maxSlots * SLOT_MINUTES)}</strong>
                      <span>
                        {activeDraft.maxSlots}{' '}
                        {activeDraft.maxSlots === 1 ? 'interval' : 'intervale'} / zi
                      </span>
                    </div>
                    <button
                      type="button"
                      className="adm__step-btn"
                      aria-label="Crește numărul maxim de intervale"
                      disabled={activeDraft.maxSlots >= totalSlots}
                      onClick={() => patch({ maxSlots: activeDraft.maxSlots + 1 })}
                    >
                      <FiPlus size={18} />
                    </button>
                  </div>
                </div>
              </section>

              {/* Card 5: cum se folosesc uscătoarele (cu orar sau primul venit, primul servit) */}
              <section className="adm__panel-card adm__panel-card--wide">
                <h3 className="adm__card-heading">Cum se folosesc uscătoarele</h3>
                <p className="adm__card-sub">
                  Alege dacă studenții rezervă uscătoarele din timp, ca mașinile, sau le pornesc pe loc când le găsesc
                  libere. Mașinile de spălat se rezervă întotdeauna din timp.
                </p>
                <DryerStyleChoice
                  name="admin-dryer-style"
                  value={activeDraft.dryerStyle}
                  onChange={(dryerStyle) => patch({ dryerStyle })}
                  disabled={saving}
                />
                {activeDraft.dryerStyle !== saved.dryerStyle && (
                  <p className="adm__note">
                    {activeDraft.dryerStyle === DRYER_STYLES.FIRST_COME
                      ? 'Rezervările deja făcute la uscătoare rămân valabile. După salvare, studenții nu mai pot face rezervări noi din timp: pornesc uscătorul liber cu „Pornește acum”.'
                      : 'După salvare, uscătoarele primesc din nou orar și pot fi rezervate din timp, ca mașinile.'}
                  </p>
                )}
              </section>
            </div>

            <div className="adm__settings-footer">
              <p className="adm__note">
                Rezervările deja făcute rămân. Cele care ies din noul program se anulează, iar dacă scazi limita de intervale, studenții care o depășesc nu mai pot rezerva până nu coboară sub ea.
              </p>

              <div className="adm__settings-actions">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setStatus(null);
                    setDraft({ ...DEFAULT_SETTINGS });
                    setWasherCountDraft(null);
                    setDryerCountDraft(null);
                  }}
                  className="adm__btn adm__btn--ghost"
                >
                  Valori implicite
                </button>
                <button
                  type="button"
                  disabled={!dirty || !!error || saving}
                  onClick={handleSave}
                  className="adm__btn adm__btn--primary"
                >
                  {saving ? 'Se salvează...' : 'Salvează modificările'}
                </button>
              </div>
            </div>

            <div className="adm__settings-camin">
              <CaminDetailsCard />
            </div>
          </div>
        )}
      </main>

      {/* BOTTOM NAVIGATION BAR PE TELEFON (< 1024px) */}
      <nav className="adm__bottom-nav" aria-label="Navigare mobilă administrare">
        <button
          type="button"
          onClick={() => selectSection('dashboard')}
          className={`adm__bottom-nav-item ${
            activeSection === 'dashboard' ? 'adm__bottom-nav-item--active' : ''
          }`}
        >
          <FiGrid size={20} aria-hidden="true" />
          <span>Dashboard</span>
        </button>

        <button
          type="button"
          onClick={() => selectSection('machines')}
          className={`adm__bottom-nav-item ${
            activeSection === 'machines' ? 'adm__bottom-nav-item--active' : ''
          }`}
        >
          <FiTool size={20} aria-hidden="true" />
          <span>Mașini</span>
        </button>

        <button
          type="button"
          onClick={() => selectSection('bookings')}
          className={`adm__bottom-nav-item ${
            activeSection === 'bookings' ? 'adm__bottom-nav-item--active' : ''
          }`}
        >
          <FiCalendar size={20} aria-hidden="true" />
          <span>Programări</span>
        </button>

        <button
          type="button"
          onClick={() => selectSection('users')}
          className={`adm__bottom-nav-item ${
            activeSection === 'users' ? 'adm__bottom-nav-item--active' : ''
          }`}
        >
          <FiUsers size={20} aria-hidden="true" />
          <span>Utilizatori</span>
        </button>

        <button
          type="button"
          onClick={() => selectSection('settings')}
          className={`adm__bottom-nav-item ${
            activeSection === 'settings' ? 'adm__bottom-nav-item--active' : ''
          }`}
        >
          <FiSliders size={20} aria-hidden="true" />
          <span>Setări</span>
        </button>
      </nav>

      {movingUser && (
        <MoveUserDialog
          user={movingUser}
          onClose={() => setMovingUser(null)}
          onMoved={(text) => {
            setMovingUser(null);
            setStatus({ type: 'ok', text });
          }}
        />
      )}

      {deletingUser && (
        <ConfirmDialog
          title="Ștergi utilizatorul?"
          text="Contul și toate programările lui se șterg definitiv. Acțiunea nu poate fi anulată."
          confirmLabel="Da, șterge"
          cancelLabel="Renunță"
          danger
          busy={busyUserId === deletingUser.id}
          error={deleteError}
          onConfirm={handleDeleteUser}
          onClose={() => setDeletingUser(null)}
        >
          {deletingUser.name || deletingUser.email} · {deletingUser.email} · camera {deletingUser.room || '—'}
        </ConfirmDialog>
      )}

      {maintConflicts && (
        <ConfirmDialog
          title={
            maintConflicts.list.length === 1
              ? 'Mentenanța anulează o programare'
              : `Mentenanța anulează ${maintConflicts.list.length} programări`
          }
          text="Programările de mai jos se suprapun cu mentenanța și vor fi anulate. Fiecare student primește un email cu motivul."
          confirmLabel="Anulează-le și salvează"
          cancelLabel="Înapoi"
          danger
          busy={addingMaint}
          onConfirm={() => saveMaintenance(maintConflicts.input)}
          onClose={() => setMaintConflicts(null)}
        >
          <ul className="adm__conflicts">
            {maintConflicts.list.map((c) => (
              <li key={c.id} className="adm__conflicts-item">
                <span>
                  {c.userName || 'Student'}
                  {c.room && <span className="adm__conflicts-muted"> · camera {c.room}</span>}
                </span>
                <span className="adm__conflicts-muted">
                  {machinesMap[c.machineId]?.name ?? c.machineId} · {formatMaintDateRange(c.date)} ·{' '}
                  {formatClock(c.startMinutes)} – {formatClock(c.endMinutes)}
                </span>
              </li>
            ))}
          </ul>
        </ConfirmDialog>
      )}

      {maintToDelete && (
        <ConfirmDialog
          title="Ștergi intervalul de mentenanță?"
          text="Aparatele redevin rezervabile în acest interval. Programările anulate de mentenanță rămân anulate."
          confirmLabel="Da, șterge"
          cancelLabel="Renunță"
          danger
          busy={deletingMaintId === maintToDelete.id}
          error={maintDeleteError}
          onConfirm={handleDeleteMaintenance}
          onClose={() => {
            setMaintToDelete(null);
            setMaintDeleteError(null);
          }}
        >
          {maintToDelete.machineIds.map((id) => machinesMap[id]?.name ?? id).join(', ')}
          {' · '}
          {formatMaintDateRange(maintToDelete.startDate, maintToDelete.endDate)}
          {' · '}
          {formatClock(maintToDelete.startMinutes)} – {formatClock(maintToDelete.endMinutes)}
        </ConfirmDialog>
      )}
    </div>
  );
};

export default AdminPanel;
