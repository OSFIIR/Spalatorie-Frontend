/**
 * @fileoverview Secțiunea „Programări”: toate rezervările căminului, filtrele și anularea / ștergerea.
 *
 * DE UNDE VIN REZERVĂRILE?
 * Nu din lista comună a aplicației (`useBookings`), care are doar rezervările active, de azi încolo.
 * Adminul are endpoint-ul lui, `GET /programari/{camin}/admin?zile=7`, care trimite și rezervările
 * terminate sau anulate din ultimele 7 zile. Așa apar la „Finalizate” și „Anulate”.
 *
 * LIVE
 * Ascultăm aceleași mesaje ca restul aplicației (`onLive('programari')`), dar păstrăm și rezervările anulate
 * (`keepCancelled`): o anulare mută rezervarea la „Anulate”, nu o face să dispară. Un mesaj `null`
 * (legătura s-a refăcut) înseamnă „cere din nou toată lista”.
 *
 * `now` se actualizează la 30 de secunde, ca o programare să treacă singură din „viitoare” în „în curs”
 * și apoi în „finalizate”.
 */
import { useState, useEffect, useMemo, useCallback } from 'react';
import { adminCancelBooking, applyBookingChanges, deleteBooking, getAdminBookings, toBooking } from '@/api/bookingsApi';
import { userMessage } from '@/api/errors';
import { useSession } from '@/context/SessionProvider';
import { onLive } from '@/live/socket';
import { logError } from '@/utils/logger';
import { SLOT_MINUTES } from '@/models/settingsModel';
import { toast_error, toast_success, toast_warn } from '@/utils/Toasts';
import { differenceInMinutes, format, isSameDay } from 'date-fns';
import { t } from '@/i18n/i18n';

/** Câte zile în urmă aducem rezervările terminate și anulate. */
const ADMIN_HISTORY_DAYS = 7;

/**
 * @param {object} deps `machinesMap` (mașinile după id) și `bookingsSubFilter`, filtrul ales, citit din adresă
 *   de `AdminPanel` (`all` | `in_progress` | `upcoming` | `completed` | `cancelled`).
 * @returns {object} Starea și acțiunile, citite de secțiunile panoului din obiectul `admin`.
 */
export function useAdminBookings({ machinesMap, bookingsSubFilter }) {
  const { activeCamin, isAdmin } = useSession();
  // Lista în formatul serverului, împreună cu căminul pentru care a fost cerută
  // (ca să nu arătăm o clipă rezervările altui cămin, când super adminul schimbă căminul).
  const [raw, setRaw] = useState({ camin: null, list: [] });

  const reloadBookings = useCallback(() => {
    if (!activeCamin || !isAdmin) return Promise.resolve();
    return getAdminBookings(activeCamin, ADMIN_HISTORY_DAYS)
      .then((list) => setRaw({ camin: activeCamin, list }))
      .catch((err) => logError('admin:bookings', err));
  }, [activeCamin, isAdmin]);

  useEffect(() => {
    reloadBookings();
    return onLive('programari', (message) => {
      if (!message) reloadBookings();
      else
        setRaw((s) => ({
          ...s,
          list: applyBookingChanges(s.list, message.changes || [], { keepCancelled: true }),
        }));
    });
  }, [reloadBookings]);

  const allBookings = useMemo(
    () => (raw.camin === activeCamin ? raw.list.map(toBooking) : []),
    [raw, activeCamin]
  );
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

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();

    const filtered = allBookings.filter((b) => {
      if (bookingsSubFilter === 'in_progress' && !(b.status !== 'cancelled' && b.start <= now && b.end > now)) {
        return false;
      }
      if (bookingsSubFilter === 'upcoming' && !(b.status !== 'cancelled' && b.start > now)) {
        return false;
      }
      if (bookingsSubFilter === 'completed' && !(b.status !== 'cancelled' && b.end <= now)) {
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

  /**
   * Schimbă direct o programare în lista locală, fără să mai așteptăm serverul („optimistic update”).
   *
   * DE CE?
   * Adminul vede rezultatul pe loc (programarea trece la „Anulate” sau dispare), nu după o secundă.
   * Dacă serverul refuză, punem la loc varianta veche (`putBack`) și arătăm eroarea.
   *
   * @param {string} id
   * @param {object | null} change Câmpurile noi (în formatul serverului), sau `null` = scoate programarea.
   */
  const changeLocal = (id, change) =>
    setRaw((s) => ({
      ...s,
      list: s.list.flatMap((p) => {
        if (String(p.id) !== String(id)) return [p];
        return change ? [{ ...p, ...change }] : [];
      }),
    }));

  /**
   * Pune la loc o programare exact cum era (după ce serverul a refuzat schimbarea).
   *
   * @param {object} original Programarea în formatul serverului.
   */
  const putBack = (original) =>
    setRaw((s) => ({
      ...s,
      list: [...s.list.filter((p) => String(p.id) !== String(original.id)), original],
    }));

  /** @param {string} id @returns {object | undefined} Programarea în formatul serverului. */
  const findRaw = (id) => raw.list.find((p) => String(p.id) === String(id));

  const handleCancelBooking = async (booking) => {
    if (busyBookingId || booking.status === 'cancelled') return;
    const reason = (cancelReasons[booking.id] ?? '').trim();

    if (reason.length < 6) {
      setReasonErrorId(booking.id);
      toast_warn(t('Introdu un motiv de cel puțin 6 caractere în câmpul „Motiv anulare...” înainte de a anula programarea.'));
      return;
    }

    const original = findRaw(booking.id);
    setBusyBookingId(booking.id);
    setReasonErrorId(null);
    changeLocal(booking.id, { status: 'CANCEL', adminMessage: reason });
    try {
      await adminCancelBooking(booking.id, reason);
      toast_success(t('Programarea a fost anulată.'));
    } catch (err) {
      if (original) putBack(original);
      logError('admin:booking-cancel', err);
      toast_error(userMessage(err));
    }
    setBusyBookingId(null);
  };

  const handleDeleteBooking = async (booking) => {
    if (busyBookingId) return;
    const original = findRaw(booking.id);
    setBusyBookingId(booking.id);
    changeLocal(booking.id, null);
    try {
      await deleteBooking(booking.id);
      toast_success(t('Programarea a fost ștearsă integral.'));
    } catch (err) {
      if (original) putBack(original);
      logError('admin:booking-delete', err);
      toast_error(userMessage(err));
    }
    setBusyBookingId(null);
  };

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

  return {
    allBookings,
    /** Adevărat până sosește lista pentru căminul curent: secțiunile arată atunci carduri gri. */
    bookingsLoading: raw.camin !== activeCamin,
    bookingSearch,
    busyBookingId,
    cancelReasons,
    categorizedBookings,
    consecutiveIds,
    filteredBookings,
    getBookingProgress,
    handleCancelBooking,
    handleDeleteBooking,
    now,
    onlyConsecutive,
    reasonErrorId,
    reloadBookings,
    setBookingSearch,
    setBusyBookingId,
    setCancelReasons,
    setNow,
    setOnlyConsecutive,
    setReasonErrorId,
    setSortDesc,
    sortDesc,
  };
}
