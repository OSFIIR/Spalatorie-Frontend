/**
 * @fileoverview Panoul de administrare al căminului (`/admin`), vizibil doar adminilor aprobați
 * (și super adminului, pentru căminul în care a intrat).
 *
 * SECȚIUNILE PAGINII (de sus în jos; unele se deschid ca „acordeon”)
 * 1. Setări disponibilitate: cu câte zile înainte se poate rezerva.
 * 2. Mentenanță: alegi mașinile, zilele și un interval orar continuu, un motiv și dacă anunți pe email.
 * 3. Utilizatori: lista studenților; aprobare, rol de admin, mutare în altă cameră/cămin, căutare.
 * 4. Programări: toate rezervările viitoare, cu filtre; anulare cu motiv (studentul primește email).
 * 5. Număr de mașini de spălat și uscătoare.
 * 6. Program și număr maxim de intervale pe zi (doar pentru mașinile de spălat).
 * 7. Datele căminului (`CaminDetailsCard`): email, locuri, camere, documente.
 *
 * DE UNDE VIN DATELE
 * Abonamente prin servicii (`settingsApi`, `machinesApi`, `usersApi`, `bookingsApi`). Toate se actualizează
 * live: dacă un student se înregistrează, apare imediat în listă (topic-ul `admin` pe WebSocket).
 *
 * DRAFT-URI
 * Setările se editează într-un `draft` (copie locală) și se trimit doar la „Salvează”. `saved` sunt valorile
 * de pe server; ce se afișează e `draft ?? saved`. Același tipar e folosit pentru numărul de mașini.
 *
 * SECURITATE
 * Panoul e ascuns celor care nu sunt admini, dar asta e doar interfață. Fiecare acțiune e verificată din
 * nou de server (rolul și căminul), deci un student nu poate face nimic de aici chiar dacă ajunge pe pagină.
 */
import { useState, useEffect, useMemo } from 'react';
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
  FiSearch,
} from 'react-icons/fi';
import { addDays, format, differenceInMinutes, isSameDay } from 'date-fns';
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
import CaminDetailsCard from './CaminDetailsCard';
import MoveUserDialog from './MoveUserDialog';
import ToggleSwitch from '@/components/ToggleSwitch/ToggleSwitch';
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog';
import {
  validateSettings, SLOT_MINUTES, DEFAULT_SETTINGS, formatClock, formatDuration,
} from '@/models/settingsModel';
import Loading from '@/components/Loading/Loading';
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
 * Butonul cu ora de închidere marchează sfârșitul programului, nu un slot în plus.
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
 * Cutia albă/întunecată în care stă fiecare secțiune.
 *
 * @param {{ children: import('react').ReactNode }} props
 */
const Card = ({ children }) => (
  <section className="admin-panel__card">
    {children}
  </section>
);

/**
 * Titlul unei secțiuni care se deschide/închide.
 *
 * @param {{ icon: import('react').ComponentType<any>, title: string, open: boolean, onToggle: () => void }} props
 */
const AccordionHeader = ({ icon: Icon, title, open, onToggle }) => {
  const Chevron = open ? FiChevronUp : FiChevronDown;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className={`admin-panel__accordion-header ${
        !open ? 'admin-panel__accordion-header--collapsed' : ''
      }`}
    >
      <span className="admin-panel__accordion-title">
        <Icon size={18} aria-hidden="true" className="admin-panel__accordion-icon" />
        {title}
      </span>
      <Chevron size={18} aria-hidden="true" className="admin-panel__accordion-chevron" />
    </button>
  );
};

/**
 * @returns {import('react').JSX.Element}
 */
const AdminPanel = () => {
  const { isAdmin } = useSession();
  const {
    openMinutes,
    closeMinutes,
    maxSlots,
    maxWasherSlotsPerDay,
    maxDryerSlotsPerDay,
    blockPastSlots,
    maxAdvanceDays,
    loading,
  } = useSettings();

  /** Setările salvate pe server, în forma formularului. */
  const saved = useMemo(
    () => ({
      openMinutes,
      closeMinutes,
      maxSlots,
      maxWasherSlotsPerDay,
      maxDryerSlotsPerDay,
      blockPastSlots,
      maxAdvanceDays,
    }),
    [
      openMinutes,
      closeMinutes,
      maxSlots,
      maxWasherSlotsPerDay,
      maxDryerSlotsPerDay,
      blockPastSlots,
      maxAdvanceDays,
    ]
  );

  // Spălătoarele primele, apoi uscătoarele, fiecare grup după nume („Mașina 2” înainte de „Mașina 10”).
  const { machines: machineList, machinesById: machinesMap } = useMachines();
  const machines = useMemo(
    () => [...machineList].sort((a, b) => {
      if (a.type !== b.type) return a.type === 'washer' ? -1 : 1;
      return a.name.localeCompare(b.name, 'ro', { numeric: true });
    }),
    [machineList]
  );
  const [togglingMachineId, setTogglingMachineId] = useState(null);
  const [availabilityOpen, setAvailabilityOpen] = useState(true);
  const [maintenanceOpen, setMaintenanceOpen] = useState(false);
  const [bookingsOpen, setBookingsOpen] = useState(false);
  const [usersOpen, setUsersOpen] = useState(false);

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
  const [deletingMaintId, setDeletingMaintId] = useState(null);

  // Stare Programări
  const [allBookings, setAllBookings] = useState([]);
  const [bookingSearch, setBookingSearch] = useState('');
  const [onlyActiveBookings, setOnlyActiveBookings] = useState(false);
  const [onlyConsecutive, setOnlyConsecutive] = useState(false);
  const [sortDesc, setSortDesc] = useState(true);
  const [selectedBookingIds, setSelectedBookingIds] = useState([]);
  const [cancelReasons, setCancelReasons] = useState({});
  const [reasonErrorId, setReasonErrorId] = useState(null);
  const [busyBookingId, setBusyBookingId] = useState(null);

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
        const sorted = [...list].sort((a, b) => a.name.localeCompare(b.name, 'ro', { numeric: true }));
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
    if (status?.type !== 'ok') return;
    const t = setTimeout(() => setStatus(null), 3000);
    return () => clearTimeout(t);
  }, [status]);

  // Butoanele de timp pentru mentenanță (de la openMinutes la closeMinutes inclusiv, din 30 în 30 min)
  /** Butoanele de oră pentru mentenanță: de la deschidere la închidere, din 30 în 30 de minute. */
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
  /** Id-urile programărilor lipite una de alta (aceeași mașină și zi), marcate vizual în listă. */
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

  /** Programările după filtrele alese (mașină, zi, căutare). */
  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();

    const filtered = allBookings.filter((b) => {
      if (onlyActiveBookings && b.status === 'cancelled') return false;
      if (onlyConsecutive && !consecutiveIds.has(b.id)) return false;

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
  }, [allBookings, bookingSearch, onlyActiveBookings, onlyConsecutive, consecutiveIds, machinesMap, sortDesc]);

  /** Utilizatorii după căutare și filtrul de status (toți / neaprobați / admini). */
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

  /* Protecție doar în interfață; serverul verifică singur rolul la fiecare cerere. */
  if (!isAdmin) {
    return (
      <div className="admin-panel__forbidden">
        <p className="admin-panel__forbidden-title">Acces interzis</p>
        <p className="admin-panel__forbidden-text">Această pagină este doar pentru administratori.</p>
      </div>
    );
  }

  if (loading) {
    return <Loading />;
  }

  /** Ce se afișează în formularul de setări: draft-ul, dacă există, altfel valorile salvate. */
  const activeDraft = draft ?? saved;

  const savedWasherCount = machines.filter((m) => m.type === 'washer').length;
  const savedDryerCount = machines.filter((m) => m.type === 'dryer').length;

  const activeWasherCount = washerCountDraft ?? savedWasherCount;
  const activeDryerCount = dryerCountDraft ?? savedDryerCount;

  const totalSlots = (activeDraft.closeMinutes - activeDraft.openMinutes) / SLOT_MINUTES;
  const countsDirty =
    activeWasherCount !== savedWasherCount ||
    activeDryerCount !== savedDryerCount;
  const dirty =
    countsDirty ||
    activeDraft.openMinutes !== saved.openMinutes ||
    activeDraft.closeMinutes !== saved.closeMinutes ||
    activeDraft.maxSlots !== saved.maxSlots ||
    activeDraft.maxWasherSlotsPerDay !== saved.maxWasherSlotsPerDay ||
    activeDraft.maxDryerSlotsPerDay !== saved.maxDryerSlotsPerDay ||
    activeDraft.blockPastSlots !== saved.blockPastSlots ||
    activeDraft.maxAdvanceDays !== saved.maxAdvanceDays;
  const error = validateSettings(activeDraft);

  // Modificăm formularul; limita se ajustează automat dacă programul devine prea scurt
  /**
   * Modifică draft-ul setărilor. Dacă programul devine prea scurt, limita de intervale scade automat
   * la cât încape în noul program.
   *
   * @param {Partial<typeof DEFAULT_SETTINGS>} changes
   */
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

  /** Pornește/oprește o mașină (funcționalitate încă neimplementată în backend). */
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

  /** Comută blocarea sloturilor din trecut (funcționalitate încă neimplementată în backend). */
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

  /** Salvează setările din draft (program, limite, zile în avans). */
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
   * Bifează/debifează o oră de mentenanță. Selecția rămâne mereu un singur interval continuu
   * (aceeași regulă ca în backend).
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

  /** Selectează toată ziua (de la deschidere la închidere). */
  const handleSelectAllMaintSlots = () => {
    if (allMaintSelected) {
      setMaintSelectedTimes([]);
    } else {
      setMaintSelectedTimes([...maintTimeOptions]);
    }
  };

  /** Validează formularul de mentenanță și o creează. */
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

    setAddingMaint(true);
    try {
      await maintenanceApi.create({
        machineIds: maintMachineIds,
        startDate: maintStartDate,
        endDate: maintEndDate || maintStartDate,
        startMinutes: ranges[0].startMinutes,
        endMinutes: ranges[0].endMinutes,
        motiv,
        sendEmail: maintSendEmail,
      });
      setMaintSelectedTimes([]);
      setMaintMachineIds([]);
      setMaintMotiv('');
      setStatus({
        type: 'ok',
        text: maintSendEmail
          ? 'Mentenanța a fost adăugată. Programările din interval au fost anulate, iar studenții primesc un email.'
          : 'Mentenanța a fost adăugată. Programările din interval au fost anulate.',
      });
    } catch (err) {
      logError('admin:maintenance-create', err);
      setStatus({ type: 'error', text: userMessage(err) });
    } finally {
      setAddingMaint(false);
    }
  };

  /** Șterge o mentenanță (încă neimplementată în backend). */
  const handleDeleteMaintenance = async (id) => {
    if (deletingMaintId) return;
    setDeletingMaintId(id);
    setStatus(null);
    try {
      await maintenanceApi.remove(id);
      setStatus({ type: 'ok', text: 'Intervalul de mentenanță a fost șters.' });
    } catch (err) {
      logError('admin:maintenance-delete', err);
      setStatus({ type: 'error', text: userMessage(err) });
    } finally {
      setDeletingMaintId(null);
    }
  };

  /* ------------ Acțiuni Programări ------------ */
  const selectableBookings = filteredBookings.filter((b) => b.status !== 'cancelled');
  const allSelectableSelected =
    selectableBookings.length > 0 &&
    selectableBookings.every((b) => selectedBookingIds.includes(b.id));

  /** Bifează / debifează toate programările vizibile. */
  const handleToggleSelectAllBookings = () => {
    if (allSelectableSelected) {
      setSelectedBookingIds([]);
    } else {
      setSelectedBookingIds(selectableBookings.map((b) => b.id));
    }
  };

  /** Bifează / debifează o programare. */
  const toggleSelectBooking = (id) => {
    setSelectedBookingIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  /** Anulează rezervarea unui student, cu motiv (ajunge la el pe email și în „Rezervările mele”). */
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
      setSelectedBookingIds((prev) => prev.filter((id) => id !== booking.id));
      setStatus({ type: 'ok', text: 'Programarea a fost anulată.' });
    } catch (err) {
      logError('admin:booking-cancel', err);
      setStatus({ type: 'error', text: userMessage(err) });
    } finally {
      setBusyBookingId(null);
    }
  };

  /** Șterge definitiv o rezervare. */
  const handleDeleteBooking = async (booking) => {
    if (busyBookingId) return;
    setBusyBookingId(booking.id);
    setStatus(null);
    try {
      await bookingsApi.remove(booking.id);
      setSelectedBookingIds((prev) => prev.filter((id) => id !== booking.id));
      setStatus({ type: 'ok', text: 'Programarea a fost ștearsă integral.' });
    } catch (err) {
      logError('admin:booking-delete', err);
      setStatus({ type: 'error', text: userMessage(err) });
    } finally {
      setBusyBookingId(null);
    }
  };

  /* ------------ Acțiuni Utilizatori ------------ */
  /** Aprobă / dezaprobă un cont. Studentul vede schimbarea live (bannerul apare sau dispare). */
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

  /** Face un student admin al căminului sau îi ia rolul. Backendul nu lasă căminul fără niciun admin. */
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

  /**
   * Șterge definitiv userul ales în fereastra de confirmare (`deletingUser`).
   * Dacă serverul refuză (ex. ultimul admin), eroarea rămâne în fereastră, ca adminul să vadă de ce.
   */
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

  /**
   * Caută un user după emailul scris și aplică acțiunea aleasă (aprobare, admin...).
   *
   * @param {string} action
   */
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
    addDays(new Date(), Number.isInteger(activeDraft.maxAdvanceDays) && activeDraft.maxAdvanceDays >= 1 ? activeDraft.maxAdvanceDays : 1),
    'dd/MM/yyyy'
  );

  return (
    <div className="admin-panel">
      <div className="admin-panel__header">
        <h2 className="admin-panel__title">
          <FiTool size={24} aria-hidden="true" className="admin-panel__title-icon" />
          Panou Admin
        </h2>
        <p className="admin-panel__subtitle">
          Gestionează utilizatorii, programările și setările sistemului
        </p>
      </div>

      {/* Setări Disponibilitate */}
      <section className="admin-panel__accordion">
        <AccordionHeader
          icon={FiSliders}
          title="Setări Disponibilitate"
          open={availabilityOpen}
          onToggle={() => setAvailabilityOpen((o) => !o)}
        />

        {availabilityOpen && (
          <div className="admin-panel__accordion-body">
            {features.machineToggle && machines.map((machine) => {
              const isEnabled = machine.enabled !== false;
              return (
                <div key={machine.id} className="admin-panel__option-row">
                  <div className="admin-panel__option-info">
                    <MachineIcon
                      type={machine.type}
                      size={20}
                      className="admin-panel__option-icon"
                    />
                    <div className="admin-panel__option-text">
                      <span className="admin-panel__option-name">{machine.name}</span>
                      <span
                        className={`admin-panel__option-state ${
                          isEnabled ? 'admin-panel__option-state--on' : 'admin-panel__option-state--off'
                        }`}
                      >
                        {isEnabled ? 'Activat' : 'Dezactivat'}
                      </span>
                    </div>
                  </div>

                  <ToggleSwitch
                    checked={isEnabled}
                    disabled={togglingMachineId === machine.id}
                    label={`${isEnabled ? 'Dezactivează' : 'Activează'} ${machine.name}`}
                    onChange={() => handleToggleMachine(machine)}
                  />
                </div>
              );
            })}

            {features.blockPastSlotsToggle && (
            <div className="admin-panel__option-row">
              <div className="admin-panel__option-info">
                <FiClock size={20} aria-hidden="true" className="admin-panel__option-icon" />
                <div className="admin-panel__option-text">
                  <span className="admin-panel__option-name">Blocare ore trecute</span>
                  <span
                    className={`admin-panel__option-state ${
                      activeDraft.blockPastSlots ? 'admin-panel__option-state--on' : 'admin-panel__option-state--off'
                    }`}
                  >
                    {activeDraft.blockPastSlots ? 'Activată' : 'Dezactivată'}
                  </span>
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

            {/* Zile maxime de programare în avans */}
            <div className="admin-panel__option-row">
              <div className="admin-panel__option-info">
                <FiCalendar size={20} aria-hidden="true" className="admin-panel__option-icon" />
                <div className="admin-panel__option-text">
                  <span className="admin-panel__option-name">Zile maxime de programare în avans</span>
                  <span className="admin-panel__option-state">
                    până pe {maxDateLabel}
                  </span>
                </div>
              </div>

              <div className="admin-panel__advance-controls">
                <input
                  type="number"
                  min={1}
                  max={90}
                  aria-label="Zile maxime de programare în avans"
                  value={activeDraft.maxAdvanceDays}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    patch({ maxAdvanceDays: Number.isNaN(val) ? 1 : Math.max(1, Math.min(90, val)) });
                  }}
                  className="admin-panel__days-input"
                />
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!dirty || !!error || saving}
                  className="admin-panel__inline-save"
                >
                  Salvează
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {features.maintenance && (
      <section className="admin-panel__accordion">
        <AccordionHeader
          icon={FiTool}
          title="Mentenanță"
          open={maintenanceOpen}
          onToggle={() => setMaintenanceOpen((o) => !o)}
        />

        {maintenanceOpen && (
          <div className="admin-panel__accordion-body admin-panel__maint-body">
            <h3 className="admin-panel__maint-heading">Adaugă interval mentenanță</h3>

            <div className="admin-panel__maint-form-row admin-panel__maint-form-row--dates">
              <div className="admin-panel__field">
                <label htmlFor="maint-start-date" className="admin-panel__label">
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
                  className="admin-panel__input"
                />
              </div>

              <div className="admin-panel__field">
                <label htmlFor="maint-end-date" className="admin-panel__label">
                  DATA SFÂRȘIT (OPȚIONAL)
                </label>
                <input
                  id="maint-end-date"
                  type="date"
                  min={maintStartDate || undefined}
                  value={maintEndDate}
                  onChange={(e) => setMaintEndDate(e.target.value)}
                  className="admin-panel__input"
                />
              </div>

            </div>

            <div className="admin-panel__maint-slots-header">
              <span className="admin-panel__maint-slots-label">Aparate:</span>
            </div>

            <div className="admin-panel__maint-slots-grid">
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
                    className={`admin-panel__maint-slot ${
                      selected ? 'admin-panel__maint-slot--selected' : ''
                    }`}
                  >
                    {m.id}
                  </button>
                );
              })}
            </div>

            <div className="admin-panel__maint-slots-header">
              <span className="admin-panel__maint-slots-label">Alege intervalul:</span>
              <button
                type="button"
                onClick={handleSelectAllMaintSlots}
                className="admin-panel__maint-select-all"
              >
                {allMaintSelected ? 'Deselectează tot' : 'Selectează toată ziua'}
              </button>
            </div>
            <p className="admin-panel__maint-hint">
              {!maintRange
                ? 'Apasă ora de început, apoi ora de final.'
                : `Interval ales: ${formatClock(maintRange.startMinutes)} – ${formatClock(maintRange.endMinutes)}${
                  maintSelectedTimes.length === 1 ? '. Apasă altă oră ca să îl extinzi.' : ''
                }`}
            </p>

            <div className="admin-panel__maint-slots-grid">
              {maintTimeOptions.map((m) => {
                const selected = maintSelectedTimes.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleMaintTime(m)}
                    className={`admin-panel__maint-slot ${
                      selected ? 'admin-panel__maint-slot--selected' : ''
                    }`}
                  >
                    {formatClock(m)}
                  </button>
                );
              })}
            </div>

            <div className="admin-panel__field admin-panel__maint-motiv">
              <label htmlFor="maint-motiv" className="admin-panel__label">
                MOTIV
              </label>
              <textarea
                id="maint-motiv"
                rows={3}
                maxLength={500}
                value={maintMotiv}
                onChange={(e) => setMaintMotiv(e.target.value)}
                placeholder="De exemplu: înlocuirea pompei de evacuare"
                className="admin-panel__input admin-panel__textarea"
              />
            </div>

            <label className="admin-panel__checkbox-label admin-panel__maint-email">
              <input
                type="checkbox"
                checked={maintSendEmail}
                onChange={(e) => setMaintSendEmail(e.target.checked)}
              />
              <span>Anunță pe email toți studenții aprobați din cămin</span>
            </label>

            <div className="admin-panel__maint-submit-row">
              <button
                type="button"
                onClick={handleAddMaintenance}
                disabled={addingMaint || maintMachineIds.length === 0 || !maintStartDate || maintSelectedTimes.length === 0}
                className="admin-panel__maint-add-btn"
              >
                {addingMaint ? 'Se adaugă...' : 'Adaugă Mentenanță'}
              </button>
            </div>

            {features.maintenanceList && (
            <>
            <h3 className="admin-panel__maint-heading admin-panel__maint-heading--table">
              Intervale de mentenanță
            </h3>

            <div className="admin-panel__table-wrap">
              <table className="admin-panel__table">
                <thead>
                  <tr>
                    <th>DATA</th>
                    <th>MAȘINA</th>
                    <th>INTERVAL</th>
                    <th className="admin-panel__th-actions">ACȚIUNI</th>
                  </tr>
                </thead>
                <tbody>
                  {maintenances.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="admin-panel__table-empty">
                        Nu există intervale de mentenanță configurate.
                      </td>
                    </tr>
                  ) : (
                    maintenances.map((item) => (
                      <tr key={item.id}>
                        <td>{formatMaintDateRange(item.startDate, item.endDate)}</td>
                        <td>{machinesMap[item.machineId]?.name ?? item.machineId}</td>
                        <td>
                          {formatClock(item.startMinutes)} - {formatClock(item.endMinutes)}
                        </td>
                        <td className="admin-panel__td-actions">
                          <button
                            type="button"
                            disabled={deletingMaintId === item.id}
                            onClick={() => handleDeleteMaintenance(item.id)}
                            className="admin-panel__btn-danger"
                          >
                            Șterge
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            </>
            )}
          </div>
        )}
      </section>
      )}

      <section className="admin-panel__accordion">
        <AccordionHeader
          icon={FiUser}
          title={features.userList ? `Utilizatori (${filteredUsers.length})` : 'Utilizatori'}
          open={usersOpen}
          onToggle={() => setUsersOpen((o) => !o)}
        />

        {usersOpen && (
          <div className="admin-panel__accordion-body admin-panel__users-body">
            {!features.userList ? (
              <div className="admin-panel__user-email">
                <p className="admin-panel__card-desc">
                  Aprobă, dezactivează sau schimbă rolul unui utilizator din căminul tău după adresa de email.
                </p>
                <input
                  type="email"
                  placeholder="email@exemplu.ro"
                  value={userEmail}
                  onChange={(e) => setUserEmail(e.target.value)}
                  className="admin-panel__search-input"
                  aria-label="Emailul utilizatorului"
                />
                <div className="admin-panel__booking-actions">
                  <button
                    type="button"
                    disabled={!userEmailValid || Boolean(busyUserId)}
                    onClick={() => handleUserByEmail('approve')}
                    className="admin-panel__btn-user-status admin-panel__btn-user-status--activate"
                  >
                    Aprobă
                  </button>
                  <button
                    type="button"
                    disabled={!userEmailValid || Boolean(busyUserId)}
                    onClick={() => handleUserByEmail('disable')}
                    className="admin-panel__btn-user-status admin-panel__btn-user-status--deactivate"
                  >
                    Dezactivează
                  </button>
                  <button
                    type="button"
                    disabled={!userEmailValid || Boolean(busyUserId)}
                    onClick={() => handleUserByEmail('admin')}
                    className="admin-panel__btn-user-role"
                  >
                    Fă admin
                  </button>
                  <button
                    type="button"
                    disabled={!userEmailValid || Boolean(busyUserId)}
                    onClick={() => handleUserByEmail('user')}
                    className="admin-panel__btn-user-role admin-panel__btn-user-role--demote"
                  >
                    Fă user
                  </button>
                </div>
              </div>
            ) : (
            <>
            <div className="admin-panel__users-search-wrap">
              <FiSearch size={16} aria-hidden="true" className="admin-panel__users-search-icon" />
              <input
                type="text"
                placeholder="Caută utilizatori..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="admin-panel__users-search-input"
              />
            </div>

            <div className="admin-panel__table-wrap">
              <table className="admin-panel__table admin-panel__table--users">
                <thead>
                  <tr>
                    <th>NUME</th>
                    <th>EMAIL</th>
                    <th>CAMERĂ</th>
                    <th>TELEFON</th>
                    <th>APROBAT</th>
                    <th>ROL</th>
                    <th className="admin-panel__th-actions">ACȚIUNI</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="admin-panel__table-empty">
                        Nu există utilizatori care să corespundă căutării.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const isBusy = busyUserId === u.id;
                      const isApproved = u.approved !== false;
                      const isAdminRole = u.role === 'admin';

                      return (
                        <tr
                          key={u.id}
                          className={`admin-panel__user-row ${
                            isApproved
                              ? 'admin-panel__user-row--approved'
                              : 'admin-panel__user-row--disabled'
                          }`}
                        >
                          <td className="admin-panel__td-user-name">{u.name || '—'}</td>
                          <td className="admin-panel__td-user-email">{u.email || '—'}</td>
                          <td className="admin-panel__td-nowrap">{u.room || '—'}</td>
                          <td className="admin-panel__td-nowrap">{u.phone || '—'}</td>
                          <td className="admin-panel__td-nowrap">{isApproved ? 'Da' : 'Nu'}</td>
                          <td className="admin-panel__td-nowrap">{u.role}</td>
                          <td className="admin-panel__td-actions">
                            <div className="admin-panel__booking-actions">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleUserApproved(u)}
                                className={`admin-panel__btn-user-status ${
                                  isApproved
                                    ? 'admin-panel__btn-user-status--deactivate'
                                    : 'admin-panel__btn-user-status--activate'
                                }`}
                              >
                                {isApproved ? 'Dezactivează' : 'Activează'}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleUserRole(u)}
                                className={`admin-panel__btn-user-role ${
                                  isAdminRole ? 'admin-panel__btn-user-role--demote' : ''
                                }`}
                              >
                                {isAdminRole ? 'Remove Admin' : 'Make Admin'}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setStatus(null);
                                  setMovingUser(u);
                                }}
                                className="admin-panel__btn-user-role"
                              >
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
                                className="admin-panel__btn-user-status admin-panel__btn-user-status--deactivate"
                              >
                                Șterge
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            </>
            )}
          </div>
        )}
      </section>

      {/* Programări */}
      <section className="admin-panel__accordion">
        <AccordionHeader
          icon={FiCalendar}
          title={`Programări (${filteredBookings.length})`}
          open={bookingsOpen}
          onToggle={() => setBookingsOpen((o) => !o)}
        />

        {bookingsOpen && (
          <div className="admin-panel__accordion-body admin-panel__bookings-body">
            <div className="admin-panel__bookings-toolbar">
              <input
                type="text"
                placeholder="Caută (nume, cameră, mașină, dată...)"
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                className="admin-panel__search-input"
              />

              <div className="admin-panel__bookings-filters">
                <label className="admin-panel__checkbox-label">
                  <input
                    type="checkbox"
                    checked={onlyActiveBookings}
                    onChange={(e) => setOnlyActiveBookings(e.target.checked)}
                  />
                  <span>Arată doar rezervările active</span>
                </label>

                <label className="admin-panel__checkbox-label">
                  <input
                    type="checkbox"
                    checked={onlyConsecutive}
                    onChange={(e) => setOnlyConsecutive(e.target.checked)}
                  />
                  <span>Intervale consecutive</span>
                </label>
              </div>
            </div>

            <div className="admin-panel__table-wrap">
              <table className="admin-panel__table admin-panel__table--bookings">
                <thead>
                  <tr>
                    {features.adminCancelBooking && (
                    <th className="admin-panel__th-check">
                      <input
                        type="checkbox"
                        checked={allSelectableSelected}
                        onChange={handleToggleSelectAllBookings}
                        aria-label="Selectează toate programările active"
                      />
                    </th>
                    )}
                    <th
                      className="admin-panel__th-sortable"
                      onClick={() => setSortDesc((d) => !d)}
                    >
                      DATA {sortDesc ? '↓' : '↑'}
                    </th>
                    <th>MAȘINĂ</th>
                    <th className="admin-panel__th-wrap">ORĂ<br />ÎNCEPUT</th>
                    <th className="admin-panel__th-wrap">ORĂ<br />SFÂRȘIT</th>
                    <th>DURATA</th>
                    <th>NUME</th>
                    <th>CAMERĂ</th>
                    {features.adminCancelBooking && <th>MOTIV ANULARE</th>}
                    {features.adminCancelBooking && <th className="admin-panel__th-actions">ACȚIUNI</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.length === 0 ? (
                    <tr>
                      <td colSpan={features.adminCancelBooking ? 10 : 7} className="admin-panel__table-empty">
                        Nu există programări care să corespundă criteriilor.
                      </td>
                    </tr>
                  ) : (
                    filteredBookings.map((b) => {
                      const isCancelled = b.status === 'cancelled';
                      const durationMin = Math.max(0, differenceInMinutes(b.end, b.start));
                      const machineName = machinesMap[b.machineId]?.name ?? b.machineId;
                      const reasonValue = isCancelled
                        ? b.cancelReason || ''
                        : cancelReasons[b.id] ?? '';
                      const isBusy = busyBookingId === b.id;

                      return (
                        <tr
                          key={b.id}
                          className={`admin-panel__booking-row ${
                            isCancelled ? 'admin-panel__booking-row--cancelled' : ''
                          }`}
                        >
                          {features.adminCancelBooking && (
                          <td className="admin-panel__td-check">
                            <input
                              type="checkbox"
                              disabled={isCancelled}
                              checked={!isCancelled && selectedBookingIds.includes(b.id)}
                              onChange={() => toggleSelectBooking(b.id)}
                              aria-label={`Selectează programarea din ${format(b.start, 'dd/MM/yyyy')}`}
                            />
                          </td>
                          )}
                          <td className="admin-panel__td-nowrap">{format(b.start, 'dd/MM/yyyy')}</td>
                          <td className="admin-panel__td-nowrap">{machineName}</td>
                          <td className="admin-panel__td-nowrap">{format(b.start, 'HH:mm')}</td>
                          <td className="admin-panel__td-nowrap">{format(b.end, 'HH:mm')}</td>
                          <td className="admin-panel__td-nowrap">{durationMin} min</td>
                          <td className="admin-panel__td-name">{b.userName || b.userId || '—'}</td>
                          <td className="admin-panel__td-nowrap">{b.room || '—'}</td>
                          {features.adminCancelBooking && (
                          <>
                          <td className="admin-panel__td-reason">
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
                              className={`admin-panel__reason-input ${
                                reasonErrorId === b.id ? 'admin-panel__reason-input--error' : ''
                              }`}
                            />
                          </td>
                          <td className="admin-panel__td-actions">
                            <div className="admin-panel__booking-actions">
                              <button
                                type="button"
                                disabled={isCancelled || isBusy}
                                onClick={() => handleCancelBooking(b)}
                                className={`admin-panel__btn-cancel ${
                                  isCancelled ? 'admin-panel__btn-cancel--done' : ''
                                }`}
                              >
                                {isCancelled ? 'Anulat' : 'Anulează'}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeleteBooking(b)}
                                className="admin-panel__btn-danger admin-panel__btn-danger--sm"
                              >
                                Șterge
                              </button>
                            </div>
                          </td>
                          </>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>


      <CaminDetailsCard />

      {/* Număr de mașini de spălat și uscătoare */}
      <Card>
        <h3 className="admin-panel__card-title">Număr de mașini și uscătoare</h3>
        <p className="admin-panel__card-desc">
          Configurează câte mașini de spălat și câte uscătoare sunt instalate în spălătoria căminului.
        </p>

        <div className="admin-panel__daily-limits">
          <div className="admin-panel__daily-limit-box">
            <div className="admin-panel__daily-limit-head">
              <MachineIcon type="washer" size={20} className="admin-panel__option-icon" />
              <span>Mașini de spălat</span>
            </div>

            <div className="admin-panel__stepper">
              <button
                type="button"
                className="admin-panel__step-btn"
                aria-label="Scade numărul de mașini de spălat"
                disabled={activeWasherCount <= 1}
                onClick={() => {
                  setStatus(null);
                  setWasherCountDraft(Math.max(1, activeWasherCount - 1));
                }}
              >
                <FiMinus size={20} aria-hidden="true" />
              </button>

              <div className="admin-panel__stepper-display" aria-live="polite">
                <p className="admin-panel__stepper-value">{activeWasherCount}</p>
                <p className="admin-panel__stepper-sub">
                  {activeWasherCount === 1 ? 'mașină de spălat' : 'mașini de spălat'}
                </p>
              </div>

              <button
                type="button"
                className="admin-panel__step-btn"
                aria-label="Crește numărul de mașini de spălat"
                disabled={activeWasherCount >= MAX_MACHINES}
                onClick={() => {
                  setStatus(null);
                  setWasherCountDraft(Math.min(MAX_MACHINES, activeWasherCount + 1));
                }}
              >
                <FiPlus size={20} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="admin-panel__daily-limit-box">
            <div className="admin-panel__daily-limit-head">
              <MachineIcon type="dryer" size={20} className="admin-panel__option-icon" />
              <span>Uscătoare</span>
            </div>

            <div className="admin-panel__stepper">
              <button
                type="button"
                className="admin-panel__step-btn"
                aria-label="Scade numărul de uscătoare"
                disabled={activeDryerCount <= 0}
                onClick={() => {
                  setStatus(null);
                  setDryerCountDraft(Math.max(0, activeDryerCount - 1));
                }}
              >
                <FiMinus size={20} aria-hidden="true" />
              </button>

              <div className="admin-panel__stepper-display" aria-live="polite">
                <p className="admin-panel__stepper-value">{activeDryerCount}</p>
                <p className="admin-panel__stepper-sub">
                  {activeDryerCount === 1 ? 'uscător' : 'uscătoare'}
                </p>
              </div>

              <button
                type="button"
                className="admin-panel__step-btn"
                aria-label="Crește numărul de uscătoare"
                disabled={activeDryerCount >= MAX_MACHINES}
                onClick={() => {
                  setStatus(null);
                  setDryerCountDraft(Math.min(MAX_MACHINES, activeDryerCount + 1));
                }}
              >
                <FiPlus size={20} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* Program */}
      <Card>
        <h3 className="admin-panel__card-title">Program de rezervare</h3>
        <p className="admin-panel__card-desc">
          Intervalul orar în care se pot face rezervări, din 30 în 30 de minute.
        </p>

        <div className="admin-panel__grid">
          <div className="admin-panel__field">
            <label htmlFor="admin-open" className="admin-panel__label">
              Deschidere
            </label>
            <select
              id="admin-open"
              className="admin-panel__select"
              value={activeDraft.openMinutes}
              onChange={(e) => patch({ openMinutes: Number(e.target.value) })}
            >
              {OPEN_OPTIONS.map((m) => (
                <option key={m} value={m} disabled={m >= activeDraft.closeMinutes}>
                  {formatClock(m)}
                </option>
              ))}
            </select>
            <FiChevronDown size={18} aria-hidden="true" className="admin-panel__chevron" />
          </div>

          <div className="admin-panel__field">
            <label htmlFor="admin-close" className="admin-panel__label">
              Închidere
            </label>
            <select
              id="admin-close"
              className="admin-panel__select"
              value={activeDraft.closeMinutes}
              onChange={(e) => patch({ closeMinutes: Number(e.target.value) })}
            >
              {CLOSE_OPTIONS.map((m) => (
                <option key={m} value={m} disabled={m <= activeDraft.openMinutes}>
                  {formatClock(m)}
                </option>
              ))}
            </select>
            <FiChevronDown size={18} aria-hidden="true" className="admin-panel__chevron" />
          </div>
        </div>

        <p className="admin-panel__summary">
          {formatClock(activeDraft.openMinutes)} - {formatClock(activeDraft.closeMinutes)} ·{' '}
          <span className="admin-panel__summary-strong">{totalSlots} intervale pe zi</span>
        </p>
      </Card>

      <Card>
        <h3 className="admin-panel__card-title">Număr maxim de intervale pe zi</h3>
        <p className="admin-panel__card-desc">
          Câte intervale de {SLOT_MINUTES} de minute poate rezerva un student într-o zi, la mașinile de spălat. Uscătoarele nu au limită.
        </p>

        <div className="admin-panel__stepper">
          <button
            type="button"
            className="admin-panel__step-btn"
            aria-label="Scade numărul maxim de intervale"
            disabled={activeDraft.maxSlots <= 1}
            onClick={() => patch({ maxSlots: activeDraft.maxSlots - 1 })}
          >
            <FiMinus size={20} aria-hidden="true" />
          </button>

          <div className="admin-panel__stepper-display" aria-live="polite">
            <p className="admin-panel__stepper-value">
              {formatDuration(activeDraft.maxSlots * SLOT_MINUTES)}
            </p>
            <p className="admin-panel__stepper-sub">
              {activeDraft.maxSlots} {activeDraft.maxSlots === 1 ? 'interval' : 'intervale'}
            </p>
          </div>

          <button
            type="button"
            className="admin-panel__step-btn"
            aria-label="Crește numărul maxim de intervale"
            disabled={activeDraft.maxSlots >= totalSlots}
            onClick={() => patch({ maxSlots: activeDraft.maxSlots + 1 })}
          >
            <FiPlus size={20} aria-hidden="true" />
          </button>
        </div>
      </Card>

      <p className="admin-panel__note">
        Rezervările deja făcute rămân. Cele care ies din noul program se anulează, iar dacă scazi limita de intervale, studenții care o depășesc nu mai pot rezerva până nu coboară sub ea.
      </p>

      {error && <p className="admin-panel__error">{error}</p>}

      {status && (
        <p
          role="status"
          className={`admin-panel__status admin-panel__status--${status.type}`}
        >
          {status.type === 'ok' ? '✓ ' : ''}{status.text}
        </p>
      )}

      <div className="admin-panel__actions">
        <button
          type="button"
          disabled={saving}
          onClick={() => {
            setStatus(null);
            setDraft({ ...DEFAULT_SETTINGS });
            setWasherCountDraft(null);
            setDryerCountDraft(null);
          }}
          className="admin-panel__btn-reset"
        >
          Valori implicite
        </button>
        <button
          type="button"
          disabled={!dirty || !!error || saving}
          onClick={handleSave}
          className="admin-panel__btn-save"
        >
          {saving ? 'Se salvează...' : 'Salvează modificările'}
        </button>
      </div>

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
    </div>
  );
};

export default AdminPanel;
