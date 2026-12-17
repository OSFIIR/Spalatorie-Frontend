import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { FiArrowLeft, FiCheck, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { format, addDays, subDays, isSameDay, differenceInCalendarDays } from 'date-fns';
import { useSession } from '@rares/context/SessionProvider';
import { createBooking, deleteBooking } from '@rares/api/bookingsApi';
import { holdsApi, holdsForMachine } from '@rares/api/holdsApi';
import { refreshHolds, useHolds } from '@rares/hooks/useHolds';
import { useMaintenances } from '@rares/hooks/useMaintenances';
import { isFullyBlockedByMaintenance } from '@rares/api/maintenanceApi';
import { useBookings } from '@rares/hooks/useBookings';
import { checkPromoPopup } from '@rares/components/popups/PromoPopupHost/promoPopup';
import { userMessage } from '@rares/api/errors';
import { toast_error, toast_warn } from '@rares/utils/Toasts';
import { useSettings } from '@rares/hooks/useSettings';
import { useMachines } from '@rares/hooks/useMachines';
import { DRYER_STYLES, SLOT_MINUTES, formatDuration } from '@rares/models/settingsModel';
import BookingOwnerDialog from '@rares/components/machines/BookingOwnerDialog/BookingOwnerDialog';
import MachineIcon from '@rares/components/machines/MachineIcon/MachineIcon';
import ScheduleSkeleton, { CellSkeleton } from './ScheduleSkeleton';
import ConfirmDialog from '@rares/components/ui/ConfirmDialog/ConfirmDialog';
import './MachineSchedule.scss';
import { dateLocale, t } from '@rares/i18n/i18n';

const HOLD_REFRESH_MS = 20000;

const CELL_LABELS = {
  free: 'Disponibil',
  busy: 'Ocupat',
  mine: 'Rezervarea mea',
  selected: 'Selectat',
  past: 'Trecut',
  maintenance: 'Mentenanță',
  held: 'Rezervat de altcineva',
};

const MachineSchedule = () => {
  const { machineId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { activeCamin, isApproved } = useSession();
  const { machinesById, loading: machinesLoading } = useMachines();
  const {
    openMinutes,
    closeMinutes,
    blockPastSlots,
    maxSlots: maxWasherSlots,
    maxDryerSlotsPerDay,
    maxAdvanceDays,
    dryerStyle,
    loading: settingsLoading,
  } = useSettings();

  const { bookings, reload, loading: bookingsLoading } = useBookings();
  const allHolds = useHolds();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [now, setNow] = useState(new Date());
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [toCancel, setToCancel] = useState(null);
  const [owner, setOwner] = useState(null);
  const [saving, setSaving] = useState(false);
  const bodyRef = useRef(null);
  const scrollToSlotKeyRef = useRef(null);
  const initialScrollContextRef = useRef(null);
  const hadSelectedSlotsRef = useRef(false);

  const machine = machinesById[machineId] || location.state?.machine || null;
  const maintenances = useMaintenances(machine?.id);
  const dayKey = format(currentDate, 'yyyy-MM-dd');
  const isDryer = machine?.type === 'dryer';

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(interval);
  }, []);

  const holds = machine ? holdsForMachine(allHolds, machine.id, new Date(`${dayKey}T00:00:00`)) : [];

  const events = bookings.filter(
    (b) => b.machineId === machine?.id && b.status === 'active' && isSameDay(b.start, currentDate),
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
    if (event) return { status: event.mine ? 'mine' : 'busy', event };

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
  };
  const states = slots.map(slotState);
  const firstAvailableIndex = states.findIndex((state) => state.status === 'free');

  // Limita zilnică e separată: mașinile de spălat au `maxSlots`, uscătoarele `maxDryerSlotsPerDay`.
  // Numărăm intervalele userului din ziua aleasă, doar la tipul de aparat deschis acum (M = mașini, U = uscătoare).
  const maxSlots = isDryer ? maxDryerSlotsPerDay : maxWasherSlots;
  const typePrefix = isDryer ? 'U' : 'M';
  let usedToday = 0;
  bookings.forEach((b) => {
    if (!b.mine || b.status !== 'active' || !isSameDay(b.start, currentDate)) return;
    if (!b.machineId.startsWith(typePrefix)) return;
    usedToday += Math.round((b.end - b.start) / (SLOT_MINUTES * 60000));
  });
  const remaining = Math.max(0, maxSlots - usedToday);
  const limitText = t(maxSlots === 1 ? '{count} interval ({duration})' : '{count} intervale ({duration})', {
    count: maxSlots,
    duration: formatDuration(maxSlots * SLOT_MINUTES),
  });
  const typeText = isDryer ? t('la uscătoare') : t('la mașinile de spălat');
  const limitMessage =
    usedToday > 0
      ? t(
          usedToday === 1
            ? 'Poți rezerva cel mult {limit} pe zi {type}. Ai deja {used} interval rezervat în această zi.'
            : 'Poți rezerva cel mult {limit} pe zi {type}. Ai deja {used} intervale rezervate în această zi.',
          { limit: limitText, type: typeText, used: usedToday },
        )
      : t('Poți rezerva cel mult {limit} pe zi {type}.', { limit: limitText, type: typeText });

  /*
   * Selecția e mereu UN SINGUR bloc de intervale lipite (de ex. 10:00-10:30, 10:30-11:00, 11:00-11:30).
   * `handleSlotClick` o ține așa, dar între timp altcineva poate rezerva un interval din mijlocul ei
   * (mesaj live). Ca să nu rămânem cu două bucăți, păstrăm doar intervalele libere lipite de primul selectat.
   */
  const selectedSlots = [];
  for (let i = 0; i < slots.length && selectedSlots.length < remaining; i++) {
    const picked = states[i].status === 'free' && selectedKeys.includes(slots[i].key);
    if (picked) selectedSlots.push(slots[i]);
    else if (selectedSlots.length > 0) break;
  }
  const firstIndex = selectedSlots.length ? slots.indexOf(selectedSlots[0]) : -1;
  const lastIndex = firstIndex + selectedSlots.length - 1;

  const selectedRanges = [];
  selectedSlots.forEach((slot) => {
    const last = selectedRanges[selectedRanges.length - 1];
    if (last && last.end.getTime() === slot.start.getTime()) last.end = slot.end;
    else selectedRanges.push({ start: slot.start, end: slot.end });
  });

  const holdKey = selectedRanges.map((r) => `${r.start.getTime()}-${r.end.getTime()}`).join('|');

  useEffect(() => {
    if (!isApproved || !machine?.id) return;
    const day = new Date(`${dayKey}T00:00:00`);
    const ranges = holdKey
      ? holdKey.split('|').map((part) => {
          const [start, end] = part.split('-').map(Number);
          return { start: new Date(start), end: new Date(end) };
        })
      : [];

    const sendHold = () =>
      holdsApi
        .set(machine.id, day, ranges)
        .then((kept) => {
          if (ranges.length > 0 && kept === false) {
            setSelectedKeys([]);
            toast_warn(t('Selecția a expirat. Alege din nou intervalele dacă vrei să rezervi.'));
          }
        })
        .catch((err) => {
          // Altcineva a selectat aceleași intervale cu o clipă înainte: serverul îl păstrează pe primul.
          // Intervalele apar apoi în orar ca „Rezervat de X”, deci nu mai arătăm un mesaj separat.
          if (ranges.length > 0 && err?.code === 'ExistentProgramare') {
            setSelectedKeys([]);
            refreshHolds();
          }
        });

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

    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      holdsApi.set(id, day, []).catch(() => {});
    };
  }, [machine?.id, dayKey, isApproved]);

  // Poziționăm tabelul pe primul interval liber; pagina rămâne sus.
  useEffect(() => {
    const body = bodyRef.current;
    const context = `${machine?.id}|${dayKey}`;
    if (!body || !machine?.id || initialScrollContextRef.current === context) return;
    if (settingsLoading || machinesLoading || bookingsLoading) return;

    initialScrollContextRef.current = context;
    if (getComputedStyle(body).overflowY !== 'auto') return;
    if (firstAvailableIndex < 0) {
      body.scrollTop = 0;
      return;
    }

    const row = body.children[firstAvailableIndex];
    if (row) {
      body.scrollTo({
        top: body.scrollTop + row.getBoundingClientRect().top - body.getBoundingClientRect().top,
        behavior: 'smooth',
      });
    }
  }, [dayKey, machine?.id, settingsLoading, machinesLoading, bookingsLoading, firstAvailableIndex]);

  useEffect(() => {
    const key = scrollToSlotKeyRef.current;
    if (key === null) return;
    scrollToSlotKeyRef.current = null;
    const body = bodyRef.current;
    const row = body?.querySelector(`[data-slot-key="${key}"]`);
    if (!body || !row) return;
    if (getComputedStyle(body).overflowY === 'auto') {
      body.scrollTo({
        top: body.scrollTop + row.getBoundingClientRect().top - body.getBoundingClientRect().top,
        behavior: 'smooth',
      });
    } else {
      row.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }, [selectedKeys]);

  useEffect(() => {
    const hasSelectedSlots = selectedSlots.length > 0;
    if (hadSelectedSlotsRef.current && !hasSelectedSlots) {
      window.scrollTo(0, 0);
      const body = bodyRef.current;
      if (body && getComputedStyle(body).overflowY === 'auto' && firstAvailableIndex >= 0) {
        const row = body.children[firstAvailableIndex];
        if (row) {
          body.scrollTo({
            top: body.scrollTop + row.getBoundingClientRect().top - body.getBoundingClientRect().top,
            behavior: 'smooth',
          });
        }
      } else if (body) {
        body.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
    hadSelectedSlotsRef.current = hasSelectedSlots;
  }, [selectedSlots.length, firstAvailableIndex]);

  const handleSlotClick = (slot, state) => {
    if (state.status === 'busy') {
      setOwner(state.event);
      return;
    }
    if (state.status === 'mine') {
      setToCancel(state.event);
      return;
    }
    if (state.status !== 'free') return;

    if (!isApproved) {
      toast_warn(t('Contul tău nu este aprobat încă. Vei putea rezerva după ce un administrator îl aprobă.'));
      return;
    }

    const index = slots.indexOf(slot);
    const selected = selectedSlots.map((s) => s.key);

    // Regula selecției: un singur bloc de intervale lipite. Ca userul să înțeleagă de ce un click
    // „nu merge”, îi spunem exact ce poate face, în loc să schimbăm selecția pe ascuns.
    if (selected.includes(slot.key)) {
      // Se pot scoate doar capetele; un interval din mijloc ar rupe selecția în două bucăți.
      if (index !== firstIndex && index !== lastIndex) {
        toast_warn(t('Poți scoate doar primul sau ultimul interval, ca selecția să rămână continuă.'));
        return;
      }
      setSelectedKeys(selected.filter((key) => key !== slot.key));
      return;
    }

    const touchesSelection = index === firstIndex - 1 || index === lastIndex + 1;
    if (selected.length > 0 && !touchesSelection) {
      toast_warn(t('Intervalele trebuie să fie consecutive. Alege unul lipit de selecție.'));
      return;
    }
    if (selected.length >= remaining) {
      toast_warn(t('Ai atins limita de {limit} pe zi.', { limit: limitText }));
      return;
    }
    if (selected.length === 0) scrollToSlotKeyRef.current = slot.key;
    setSelectedKeys(index < firstIndex ? [slot.key, ...selected] : [...selected, slot.key]);
  };

  const handleBook = async () => {
    setSaving(true);
    try {
      for (const range of selectedRanges) {
        await createBooking(activeCamin, machine.id, range);
      }
      setSelectedKeys([]);
      checkPromoPopup();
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

  // Fără programul căminului nu știm nici orele, nici mașina: arătăm orarul gri (aceeași structură).
  if (settingsLoading || (!machine && machinesLoading)) return <ScheduleSkeleton />;
  if (!machine || machine.enabled === false) return <Navigate to="/" replace />;
  if (isDryer && !settingsLoading && dryerStyle === DRYER_STYLES.FIRST_COME) {
    return <Navigate to="/" replace />;
  }
  if (
    isFullyBlockedByMaintenance(
      maintenances,
      { openMinutes, closeMinutes, maxAdvanceDays, blockPastSlots },
      now,
    )
  ) {
    return <Navigate to="/" replace />;
  }

  return (
    // `--with-panel`: cât e deschisă fereastra de rezervare (fixată jos), pagina primește loc în plus dedesubt,
    // ca ultimele intervale să poată fi derulate deasupra ferestrei.
    <div className={`mc-root ${selectedSlots.length > 0 ? 'mc-root--with-panel' : ''}`}>
      <div className="mc-top">
        <button className="mc-back" onClick={() => navigate('/')} aria-label={t('Înapoi')}>
          <FiArrowLeft size={18} />
          <span className="mc-back-label">{t('Înapoi')}</span>
        </button>
        <h2 className="mc-title">
          {machine.name}
          <MachineIcon type={machine.type} size={24} className="mc-title-icon" />
        </h2>
      </div>

      <div className="mc-daynav" data-tutorial="schedule-day-navigation">
        <button
          className="mc-daynav-btn"
          onClick={() => changeDay(subDays(currentDate, 1))}
          aria-label={t('Ziua anterioară')}
        >
          <FiChevronLeft size={24} />
        </button>

        <div className="mc-daynav-label">
          <span className="mc-daynav-day">{format(currentDate, 'EEEE', { locale: dateLocale() })}</span>
          <span className="mc-daynav-date">{format(currentDate, 'dd MMMM', { locale: dateLocale() })}</span>
        </div>

        <button
          className="mc-daynav-btn"
          onClick={() => changeDay(addDays(currentDate, 1))}
          disabled={!canGoNext}
          aria-label={t('Ziua următoare')}
          title={canGoNext ? undefined : t('Poți programa cu cel mult {days} zile în avans', { days: maxAdvanceDays })}
        >
          <FiChevronRight size={24} />
        </button>
      </div>

      <div className="mc-today-wrap">
        {!isSameDay(currentDate, now) && (
          <button className="mc-today" onClick={() => changeDay(new Date())}>
            {t('Revino la ziua de azi')}
          </button>
        )}
      </div>

      <div className="mc-table" data-tutorial="schedule-slot-table">
        <div className="mc-head">
          <div>{t('Interval orar')}</div>
          <div className="mc-head-machine">{machine.name}</div>
        </div>

        <div ref={bodyRef} className="mc-body">
          {slots.map((slot, i) => {
            const state = states[i];
            const isSelected = i >= firstIndex && i <= lastIndex && firstIndex !== -1;
            const styleKey = isSelected ? 'selected' : state.status;
            const disabled = ['past', 'maintenance', 'held'].includes(state.status);
            const label =
              state.status === 'held' && state.hold.name
                ? t('Rezervat de {name}', { name: state.hold.name })
                : t(CELL_LABELS[styleKey]);

            return (
              <div key={slot.key} className="mc-row" data-slot-key={slot.key}>
                <div className="mc-time">
                  {format(slot.start, 'HH:mm')} - {format(slot.end, 'HH:mm')}
                </div>
                {/* Orele se știu, dar până vin programările nu știm dacă intervalul e liber: celulă gri. */}
                {bookingsLoading ? (
                  <CellSkeleton />
                ) : (
                  <button
                    type="button"
                    className={`mc-cell mc-cell--${styleKey}`}
                    disabled={disabled}
                    onClick={() => handleSlotClick(slot, state)}
                  >
                    {styleKey === 'selected' && <FiCheck size={16} aria-hidden="true" className="mc-cell-icon" />}
                    {label}
                  </button>
                )}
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
                  <p className="mc-panel-sub">
                    {t('Rezervare nouă, {date}', {
                      date: format(currentDate, 'EEEE, dd MMM', { locale: dateLocale() }),
                    })}
                  </p>
                  {selectedRanges.map((range) => (
                    <p key={range.start.getTime()} className="mc-panel-range">
                      {format(range.start, 'HH:mm')} - {format(range.end, 'HH:mm')}
                    </p>
                  ))}
                </div>
                <span className="mc-badge">{formatDuration(selectedSlots.length * SLOT_MINUTES)}</span>
              </div>

              {selectedSlots.length >= remaining && <p className="mc-warn">{limitMessage}</p>}

              <div className="mc-actions">
                <button className="mc-btn mc-btn--ghost" onClick={() => setSelectedKeys([])} disabled={saving}>
                  {t('Anulează')}
                </button>
                <button className="mc-btn mc-btn--primary" onClick={handleBook} disabled={saving}>
                  {saving ? t('Se salvează...') : t('Confirmă rezervarea')}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {owner && <BookingOwnerDialog booking={owner} machineName={machine.name} onClose={() => setOwner(null)} />}

      {toCancel && (
        <ConfirmDialog
          title={toCancel.start <= new Date() ? t('Oprești rezervarea în desfășurare?') : t('Anulezi rezervarea?')}
          text={
            toCancel.start <= new Date()
              ? t('Rezervarea a început deja. Dacă o anulezi, mașina devine liberă imediat pentru ceilalți.')
              : t('Intervalul devine liber pentru ceilalți.')
          }
          confirmLabel={t('Da, anulează')}
          danger
          onConfirm={handleCancel}
          onClose={() => setToCancel(null)}
        >
          {format(toCancel.start, 'EEEE, dd MMM', { locale: dateLocale() })}, {format(toCancel.start, 'HH:mm')} -{' '}
          {format(toCancel.end, 'HH:mm')}
        </ConfirmDialog>
      )}
    </div>
  );
};

export default MachineSchedule;
