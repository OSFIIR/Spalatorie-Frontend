import { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { FiArrowLeft, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { format, addDays, subDays, isSameDay, differenceInCalendarDays } from 'date-fns';
import ro from 'date-fns/locale/ro';
import { features } from '@/core/features';
import { useSession } from '@/features/auth/SessionProvider';
import { bookingsApi } from '@/features/bookings/bookingsApi';
import { holdsApi } from '@/features/bookings/holdsApi';
import { maintenanceApi } from '@/features/admin/maintenanceApi';
import { popupApi } from '@/features/popups/popupApi';
import BookingOwnerDialog from '@/features/bookings/components/BookingOwnerDialog/BookingOwnerDialog';
import PopupModal from '@/features/popups/components/PopupModal/PopupModal';
import { userMessage } from '@/core/http/errors';
import { logError } from '@/core/logger';
import MachineIcon from '@/features/machines/components/MachineIcon/MachineIcon';
import { useSettings } from '@/features/camin/hooks/useSettings';
import { useMachines } from '@/features/camin/hooks/useMachines';
import { SLOT_MINUTES, formatDuration } from '@/features/camin/settingsModel';
import Loading from '@/shared/components/Loading/Loading';
import ConfirmDialog from '@/shared/components/ConfirmDialog/ConfirmDialog';
import './MachineSchedule.scss';

const ROW_HEIGHT = 48;

const CELL_LABELS = {
  free: 'Disponibil',
  busy: 'Ocupat',
  mine: 'Rezervarea mea',
  selected: '✓ Selectat',
  past: 'Trecut',
  maintenance: 'Mentenanță',
  held: 'Rezervat de altcineva',
};

const HOLD_REFRESH_MS = 20000;

const Portal = ({ children }) => createPortal(children, document.body);

const MachineCalendar = () => {
  const { machineId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { isApproved } = useSession();
  const holdsEnabled = features.holds && isApproved;

  const [events, setEvents] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const { machinesById: machinesMap, loading: machinesLoading } = useMachines();
  const [maintenances, setMaintenances] = useState([]);
  const [holds, setHolds] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [now, setNow] = useState(new Date());
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [ownerEvent, setOwnerEvent] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [bookError, setBookError] = useState(null);
  const [popup, setPopup] = useState(null);
  const bodyRef = useRef(null);

  const machine = (machineId ? machinesMap[machineId] : null) || location.state?.machine || null;
  const handleBack = () => navigate('/');

  // Setările setate de administrator (se actualizează în timp real)
  const {
    openMinutes,
    closeMinutes,
    blockPastSlots,
    maxSlots,
    maxAdvanceDays,
  } = useSettings();

  const dailyLimitText = `${maxSlots} ${maxSlots === 1 ? 'interval' : 'intervale'} (${formatDuration(maxSlots * SLOT_MINUTES)})`;

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const unsubMine = bookingsApi.subscribeMyBookings(
      (list) => setMyBookings(list),
      (error) => logError('calendar:my-bookings', error)
    );
    return () => unsubMine();
  }, []);

  const dayKey = format(currentDate, 'yyyy-MM-dd');

  useEffect(() => {
    if (!machine?.id) return;
    const unsubBookings = bookingsApi.subscribeMachineBookings(
      machine.id,
      new Date(`${dayKey}T00:00:00`),
      (list) => setEvents(list),
      (error) => logError('calendar', error)
    );
    const unsubMaint = maintenanceApi.subscribeMachine(
      machine.id,
      (list) => setMaintenances(list),
      (error) => logError('calendar:maintenance', error)
    );
    const unsubHolds = holdsApi.subscribeMachine(
      machine.id,
      new Date(`${dayKey}T00:00:00`),
      (list) => setHolds(list),
      (error) => logError('calendar:holds', error)
    );
    return () => {
      unsubBookings();
      unsubMaint();
      unsubHolds();
    };
  }, [machine?.id, dayKey]);

  const slots = useMemo(() => {
    const y = currentDate.getFullYear();
    const m = currentDate.getMonth();
    const d = currentDate.getDate();
    const total = (closeMinutes - openMinutes) / SLOT_MINUTES;

    return Array.from({ length: total }, (_, i) => {
      const startMin = openMinutes + i * SLOT_MINUTES;
      const endMin = startMin + SLOT_MINUTES;
      const start = new Date(y, m, d, 0, startMin);
      const end = new Date(y, m, d, 0, endMin);
      return { key: start.getTime(), start, end, startMin, endMin };
    });
  }, [currentDate, openMinutes, closeMinutes]);

  const slotStates = useMemo(() => {
    return slots.map(slot => {
      // Programările deja făcute rămân active chiar dacă se aplică mentenanță ulterior.
      // (cele anulate sunt deja scoase de bookingsApi.subscribeMachineBookings)
      const event = events.find(e => slot.start < e.end && slot.end > e.start);
      if (event) {
        return { status: event.mine ? 'mine' : 'busy', event };
      }

      const inMaintenance = maintenances.some((m) => {
        const endDate = m.endDate || m.startDate;
        if (dayKey < m.startDate || dayKey > endDate) return false;
        return slot.startMin < m.endMinutes && slot.endMin > m.startMinutes;
      });
      if (inMaintenance) return { status: 'maintenance' };

      if (blockPastSlots && slot.end <= now) return { status: 'past' };

      const hold = holds.find((h) => slot.start < h.end && slot.end > h.start);
      if (hold) return { status: 'held', hold };

      return { status: 'free' };
    });
  }, [slots, events, maintenances, holds, dayKey, now, blockPastSlots]);

  const isDryer = machine?.type === 'dryer';

  const usedDailySlots = useMemo(() => {
    if (isDryer) return 0;
    let count = 0;
    myBookings.forEach((b) => {
      if (b.status === 'cancelled') return;
      if (!isSameDay(b.start, currentDate)) return;
      if (!String(b.machineId).startsWith('M')) return;
      const slotsCount = Math.round((b.end.getTime() - b.start.getTime()) / (SLOT_MINUTES * 60 * 1000));
      if (slotsCount > 0) count += slotsCount;
    });
    return count;
  }, [myBookings, currentDate, isDryer]);

  const remainingDailySlots = Math.max(0, maxSlots - usedDailySlots);
  const selectionLimit = remainingDailySlots;
  const dailyLimitMessage = isDryer
    ? `O rezervare la uscător poate avea cel mult ${dailyLimitText}.`
    : usedDailySlots > 0
    ? `Poți rezerva cel mult ${dailyLimitText} pe zi. Ai deja ${usedDailySlots} ${usedDailySlots === 1 ? 'interval rezervat' : 'intervale rezervate'} în această zi.`
    : `Poți rezerva cel mult ${dailyLimitText} pe zi.`;

  const selectedSlots = useMemo(
    () => slots
      .filter((slot, i) => slotStates[i].status === 'free' && selectedKeys.includes(slot.key))
      .slice(0, selectionLimit),
    [slots, slotStates, selectedKeys, selectionLimit]
  );

  const selectedRanges = useMemo(() => {
    const ranges = [];
    selectedSlots.forEach(slot => {
      const last = ranges[ranges.length - 1];
      if (last && last.end.getTime() === slot.start.getTime()) {
        last.end = slot.end;
      } else {
        ranges.push({ start: slot.start, end: slot.end });
      }
    });
    return ranges;
  }, [selectedSlots]);

  const holdSignature = selectedRanges.map((r) => `${r.start.getTime()}-${r.end.getTime()}`).join('|');
  useEffect(() => {
    if (!holdsEnabled || !machine?.id) return undefined;
    const day = new Date(`${dayKey}T00:00:00`);
    const ranges = holdSignature
      ? holdSignature.split('|').map((part) => {
        const [start, end] = part.split('-').map(Number);
        return { start: new Date(start), end: new Date(end) };
      })
      : [];
    const send = () => holdsApi.set(machine.id, day, ranges)
      .then((kept) => {
        if (ranges.length > 0 && kept === false) {
          setSelectedKeys([]);
          setBookError('Selecția a expirat. Alege din nou intervalele dacă vrei să rezervi.');
        }
      })
      .catch((error) => logError('calendar:hold', error));
    const debounce = setTimeout(send, 300);
    const refresh = holdSignature ? setInterval(send, HOLD_REFRESH_MS) : null;
    return () => {
      clearTimeout(debounce);
      if (refresh) clearInterval(refresh);
    };
  }, [holdSignature, machine?.id, dayKey, holdsEnabled]);

  useEffect(() => {
    if (!holdsEnabled || !machine?.id) return undefined;
    const machineIdForCleanup = machine.id;
    const day = new Date(`${dayKey}T00:00:00`);
    const onPageHide = () => holdsApi.releaseOnUnload(machineIdForCleanup, day);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      holdsApi.set(machineIdForCleanup, day, []).catch((error) => logError('calendar:hold-release', error));
    };
  }, [machine?.id, dayKey, holdsEnabled]);

  const totalMinutes = selectedSlots.length * SLOT_MINUTES;
  const limitReached = selectedSlots.length >= selectionLimit;
  const isToday = isSameDay(currentDate, now);
  const daysAhead = differenceInCalendarDays(currentDate, now);
  const canGoNext = daysAhead < maxAdvanceDays;

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    if (!isSameDay(currentDate, new Date())) {
      body.scrollTop = 0;
      return;
    }
    const idx = slots.findIndex(s => s.end > new Date());
    body.scrollTop = (idx === -1 ? slots.length : idx) * ROW_HEIGHT;
  }, [currentDate, slots]);

  const handleSlotClick = (slot, state) => {
    setBookError(null);
    if (state.status === 'busy') {
      setOwnerEvent(state.event);
      return;
    }
    if (state.status === 'mine') {
      if (!features.cancelBooking) return;
      setSelectedEvent(state.event);
      return;
    }
    if (state.status !== 'free') return;
    if (!isApproved) {
      setBookError('Contul tău nu este aprobat încă. Vei putea rezerva după ce un administrator îl aprobă.');
      return;
    }

    if (selectedKeys.includes(slot.key)) {
      setSelectedKeys(selectedKeys.filter(k => k !== slot.key));
      return;
    }
    if (remainingDailySlots <= 0) {
      setBookError(`Ai atins limita de ${dailyLimitText} pe zi.`);
      return;
    }
    if (selectedSlots.length >= selectionLimit) return;

    setSelectedKeys([...selectedKeys, slot.key]);
  };

  const handleBook = async () => {
    if (selectedRanges.length === 0 || isSaving) return;
    setIsSaving(true);
    setBookError(null);

    try {
      await bookingsApi.create(machine.id, selectedRanges);
      setSelectedKeys([]);
      popupApi.next().then((next) => {
        if (next) setPopup(next);
      });
    } catch (error) {
      logError('booking:create', error);
      setBookError(userMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    const target = selectedEvent;
    setSelectedEvent(null);
    if (!target) return;

    try {
      await bookingsApi.cancel(target.id);
    } catch (error) {
      logError('booking:cancel', error);
      setBookError(userMessage(error));
    }
  };

  const changeDay = (date) => {
    setCurrentDate(date);
    setSelectedKeys([]);
  };
  const goToPrevDay = () => changeDay(subDays(currentDate, 1));
  const goToNextDay = () => {
    if (!canGoNext) return;
    changeDay(addDays(currentDate, 1));
  };
  const goToToday = () => changeDay(new Date());

  if (!machine) {
    if (machinesLoading) {
      return <Loading />;
    }
    return <Navigate to="/" replace />;
  }

  return (
    <div className="mc-root">
      {/* Antet */}
      <div className="mc-top">
        <button className="mc-back" onClick={handleBack} aria-label="Înapoi">
          <FiArrowLeft size={18} aria-hidden="true" />
          <span className="mc-back-label">Înapoi</span>
        </button>
        <h2 className="mc-title">
          {machine.name}
          <MachineIcon
            type={machine.type}
            size={24}
            className="mc-title-icon"
          />
        </h2>
      </div>

      {/* Navigare prin zile */}
      <div className="mc-daynav">
        <button className="mc-daynav-btn" onClick={goToPrevDay} aria-label="Ziua anterioară">
          <FiChevronLeft size={24} aria-hidden="true" />
        </button>

        <div className="mc-daynav-label">
          <span className="mc-daynav-day">{format(currentDate, 'EEEE', { locale: ro })}</span>
          <span className="mc-daynav-date">{format(currentDate, 'dd MMMM', { locale: ro })}</span>
        </div>

        <button
          className="mc-daynav-btn"
          onClick={goToNextDay}
          disabled={!canGoNext}
          aria-label="Ziua următoare"
          title={!canGoNext ? `Poți programa cu cel mult ${maxAdvanceDays} zile în avans` : undefined}
        >
          <FiChevronRight size={24} aria-hidden="true" />
        </button>
      </div>

      <div className="mc-today-wrap">
        {!isToday && (
          <button className="mc-today" onClick={goToToday}>Revino la ziua de azi</button>
        )}
      </div>

      {bookError && selectedSlots.length === 0 && (
        <p className="mc-warn" role="alert">{bookError}</p>
      )}

      {/* Forma tabelului */}
      <div className="mc-table">
        <div className="mc-head">
          <div>Interval orar</div>
          <div className="mc-head-machine">{machine.name}</div>
        </div>

        <div ref={bodyRef} className={`mc-body ${selectedSlots.length > 0 ? 'mc-body--padded' : ''}`}>
          {slots.map((slot, i) => {
            const state = slotStates[i];
            const isSelected = state.status === 'free' && selectedKeys.includes(slot.key);
            const styleKey = isSelected ? 'selected' : state.status;
            const isDisabled =
              state.status === 'past' ||
              state.status === 'maintenance' ||
              state.status === 'held';
            const label = state.status === 'held' && state.hold?.name
              ? `Rezervat de ${state.hold.name}`
              : CELL_LABELS[styleKey];

            return (
              <div key={slot.key} className="mc-row">
                <div className="mc-time">
                  {format(slot.start, 'HH:mm')} - {format(slot.end, 'HH:mm')}
                </div>
                <button
                  type="button"
                  className={`mc-cell mc-cell--${styleKey}`}
                  disabled={isDisabled}
                  aria-pressed={state.status === 'free' ? isSelected : undefined}
                  onClick={() => handleSlotClick(slot, state)}
                  title={state.status === 'held' ? label : undefined}
                >
                  {label}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Panou confirmare */}
      {selectedSlots.length > 0 && (
        <Portal>
          <div className="mc-panel-wrap">
            <div className="mc-panel">
              <div className="mc-panel-top">
                <div>
                  <p className="mc-panel-sub">
                    Rezervare nouă, {format(currentDate, 'EEEE, dd MMM', { locale: ro })}
                  </p>
                  {selectedRanges.map(range => (
                    <p key={range.start.getTime()} className="mc-panel-range">
                      {format(range.start, 'HH:mm')} - {format(range.end, 'HH:mm')}
                    </p>
                  ))}
                </div>
                <span className="mc-badge">{formatDuration(totalMinutes)}</span>
              </div>

              {limitReached && (
                <p className="mc-warn">{dailyLimitMessage}</p>
              )}

              {bookError && (
                <p className="mc-warn" role="alert">{bookError}</p>
              )}

              <div className="mc-actions">
                <button className="mc-btn mc-btn--ghost" onClick={() => setSelectedKeys([])} disabled={isSaving}>
                  Anulează
                </button>
                <button className="mc-btn mc-btn--primary" onClick={handleBook} disabled={isSaving}>
                  {isSaving ? 'Se salvează...' : 'Confirmă rezervarea'}
                </button>
              </div>
            </div>
          </div>
        </Portal>
      )}

      {ownerEvent && (
        <BookingOwnerDialog booking={ownerEvent} machineName={machine?.name} onClose={() => setOwnerEvent(null)} />
      )}

      {popup && <PopupModal html={popup.html} title={popup.title} onClose={() => setPopup(null)} />}

      {/* Anulare */}
      {selectedEvent && (
        <ConfirmDialog
          title="Anulezi rezervarea?"
          text="Intervalul devine liber pentru ceilalți."
          confirmLabel="Da, anulează"
          cancelLabel="Păstrează"
          danger
          onConfirm={handleDelete}
          onClose={() => setSelectedEvent(null)}
        >
          {format(selectedEvent.start, 'EEEE, dd MMM', { locale: ro })}, {format(selectedEvent.start, 'HH:mm')} - {format(selectedEvent.end, 'HH:mm')}
        </ConfirmDialog>
      )}
    </div>
  );
};

export default MachineCalendar;
