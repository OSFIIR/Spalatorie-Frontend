/**
 * @fileoverview Orarul unei mașini (`/masini/:machineId`): vezi sloturile unei zile și rezervi.
 *
 * ACEASTA E PAGINA CENTRALĂ A APLICAȚIEI. Iată cum e gândită, de la date la ecran:
 *
 * 1. DATELE (abonamente, se actualizează singure live)
 *    - `events`: rezervările mașinii în ziua aleasă;
 *    - `myBookings`: rezervările mele (pentru limita zilnică);
 *    - `maintenances`: mentenanțele mașinii;
 *    - `holds`: ce selectează alții chiar acum („Rezervat de …”);
 *    - setările căminului (`useSettings`): programul și limita de intervale.
 *
 * 2. SLOTURILE ZILEI (`slots`)
 *    Împărțim programul în bucăți de 30 de minute. 07:00–23:00 → 32 de sloturi.
 *
 * 3. STAREA FIECĂRUI SLOT (`slotStates`), în ordinea priorității:
 *    rezervat de mine (`mine`) / de altcineva (`busy`) → în mentenanță → în trecut → ținut de altcineva
 *    (`held`) → liber (`free`). Starea decide culoarea, textul și ce se întâmplă la click.
 *
 * 4. SELECȚIA
 *    `selectedKeys` ține sloturile bifate. Din ele calculăm intervalele continue (`selectedRanges`):
 *    10:00, 10:30, 11:00 bifate → un singur interval 10:00–11:30. Fiecare interval = o cerere la server.
 *
 * 5. LIMITE
 *    La mașinile de spălat, un student poate avea cel mult `maxSlots` intervale pe zi, în total pe toate
 *    mașinile (le numărăm din `myBookings`). Uscătoarele nu au limită. Userii neaprobați nu pot selecta.
 *
 * 6. HOLD-URI
 *    Cât timp ai o selecție, o trimitem la server (după 300 ms de liniște) și o reîmprospătăm la 20 s.
 *    La plecarea de pe pagină o eliberăm. Vezi `api/holdsApi.js`.
 *
 * 7. CONFIRMARE
 *    „Confirmă rezervarea” → `bookingsApi.create` → la succes golim selecția și întrebăm dacă trebuie
 *    arătat un pop-up. Lista se actualizează singură (cache + WebSocket).
 *
 * `useMemo` apare des aici: recalculează o valoare doar când se schimbă dependențele ei. Fără el,
 * cele 32 de sloturi și stările lor s-ar recalcula la fiecare apăsare de tastă sau la fiecare minut.
 */
import { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { FiArrowLeft, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { format, addDays, subDays, isSameDay, differenceInCalendarDays } from 'date-fns';
import ro from 'date-fns/locale/ro';
import { features } from '@/config/features';
import { useSession } from '@/context/SessionProvider';
import { bookingsApi } from '@/api/bookingsApi';
import { holdsApi } from '@/api/holdsApi';
import { maintenanceApi } from '@/api/maintenanceApi';
import { popupApi } from '@/api/popupApi';
import BookingOwnerDialog from '@/components/BookingOwnerDialog/BookingOwnerDialog';
import PopupModal from '@/components/PopupModal/PopupModal';
import { userMessage } from '@/api/errors';
import { logError } from '@/utils/logger';
import MachineIcon from '@/components/MachineIcon/MachineIcon';
import { useSettings } from '@/hooks/useSettings';
import { useMachines } from '@/hooks/useMachines';
import { DRYER_STYLES, SLOT_MINUTES, formatDuration } from '@/models/settingsModel';
import Loading from '@/components/Loading/Loading';
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog';
import './MachineSchedule.scss';

/** Înălțimea unui rând din orar, în pixeli; folosită ca să derulăm la ora curentă. */
const ROW_HEIGHT = 48;

/** Textul afișat în celulă pentru fiecare stare a slotului. */
const CELL_LABELS = {
  free: 'Liber',
  busy: 'Ocupat',
  mine: 'Rezervarea mea',
  selected: 'Selectat',
  past: 'Trecut',
  maintenance: 'Mentenanță',
  held: 'Rezervat de altcineva',
};

/** La câte milisecunde retrimitem hold-ul, ca serverul să nu-l expire (TTL-ul lui e 60 s). */
const HOLD_REFRESH_MS = 20000;

/**
 * Desenează conținutul direct în `<body>` (bara de confirmare fixată jos pe ecran).
 *
 * @param {{ children: import('react').ReactNode }} props
 */
const Portal = ({ children }) => createPortal(children, document.body);

/**
 * @returns {import('react').JSX.Element}
 */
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

  /**
   * Mașina curentă: din lista căminului sau, până vine lista, din `state`-ul trimis de `MachineList`.
   * Dacă id-ul din adresă nu există, la final redirecționăm pe `/`.
   */
  const machine = (machineId ? machinesMap[machineId] : null) || location.state?.machine || null;
  const handleBack = () => navigate('/');

  /** Setările căminului, actualizate live când adminul le schimbă. */
  const {
    openMinutes,
    closeMinutes,
    blockPastSlots,
    maxSlots,
    maxAdvanceDays,
    dryerStyle,
    loading: settingsLoading,
  } = useSettings();

  const dailyLimitText = `${maxSlots} ${maxSlots === 1 ? 'interval' : 'intervale'} (${formatDuration(maxSlots * SLOT_MINUTES)})`;

  /** „Acum”, actualizat în fiecare minut, ca sloturile trecute să devină gri singure. */
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  /** Rezervările mele, necesare pentru limita zilnică de intervale. */
  useEffect(() => {
    const unsubMine = bookingsApi.subscribeMyBookings(
      (list) => setMyBookings(list),
      (error) => logError('calendar:my-bookings', error)
    );
    return () => unsubMine();
  }, []);

  /** Ziua aleasă ca text `yyyy-MM-dd`; dependență simplă și stabilă pentru efecte. */
  const dayKey = format(currentDate, 'yyyy-MM-dd');

  /**
   * Abonamentele pentru mașina și ziua curentă. Când se schimbă ziua sau mașina, cleanup-ul închide
   * abonamentele vechi și efectul le deschide pe cele noi.
   */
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

  /**
   * Toate sloturile de 30 de minute ale zilei, din programul căminului.
   * `key` e momentul de început în milisecunde: unic și ușor de comparat.
   */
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

  /** Starea fiecărui slot (aceeași ordine ca `slots`), după prioritatea descrisă în antetul fișierului. */
  const slotStates = useMemo(() => {
    return slots.map(slot => {
      /* O programare existentă are prioritate față de o mentenanță adăugată ulterior.
         Programările anulate nu ajung aici (sunt filtrate în bookingsApi). */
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

  /** Uscătoarele nu au limită de intervale. */
  const isDryer = machine?.type === 'dryer';

  /**
   * Câte intervale de 30 de minute am deja rezervate în ziua aleasă, pe toate mașinile de spălat.
   * Aceeași regulă ca în backend (`sumSloturi30MinByUser` numără doar mașinile `M*`).
   */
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

  /** Câte sloturi mai pot selecta (nelimitat la uscător). */
  const remainingDailySlots = isDryer ? Infinity : Math.max(0, maxSlots - usedDailySlots);
  const selectionLimit = remainingDailySlots;
  const dailyLimitMessage = usedDailySlots > 0
    ? `Poți rezerva cel mult ${dailyLimitText} pe zi. Ai deja ${usedDailySlots} ${usedDailySlots === 1 ? 'interval rezervat' : 'intervale rezervate'} în această zi.`
    : `Poți rezerva cel mult ${dailyLimitText} pe zi.`;

  /**
   * Sloturile selectate care sunt încă libere. Dacă între timp altcineva a rezervat unul, iese singur
   * din selecție, pentru că starea lui nu mai e `free`.
   */
  const selectedSlots = useMemo(
    () => slots
      .filter((slot, i) => slotStates[i].status === 'free' && selectedKeys.includes(slot.key))
      .slice(0, selectionLimit),
    [slots, slotStates, selectedKeys, selectionLimit]
  );

  /** Selecția grupată în intervale continue (sloturi lipite unul de altul devin un singur interval). */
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

  /**
   * Selecția ca text simplu (ex. `1732089600000-1732091400000|...`). Efectele React compară dependențele
   * după referință; un text nou apare doar când selecția chiar s-a schimbat, deci hold-ul nu e retrimis degeaba.
   */
  const holdSignature = selectedRanges.map((r) => `${r.start.getTime()}-${r.end.getTime()}`).join('|');
  /**
   * Trimite hold-ul la 300 ms după ultima schimbare (debounce: nu trimitem la fiecare click rapid)
   * și îl reîmprospătează la 20 s. Dacă serverul răspunde `false` (au trecut 5 minute), golim selecția.
   */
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

  /**
   * Eliberează hold-ul când plecăm de pe pagină sau schimbăm ziua/mașina (cleanup-ul efectului),
   * și când tab-ul se închide (`pagehide`, cu cerere `keepalive`).
   */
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

  /** La deschidere și la schimbarea zilei, derulează orarul la ora curentă (azi) sau la început. */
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

  /**
   * Ce se întâmplă la click pe un slot, după starea lui:
   * - `busy`: arată cine l-a rezervat;
   * - `mine`: propune anularea;
   * - `free`: îl selectează sau deselectează (dacă ești aprobat și nu ai atins limita).
   *
   * @param {{ key: number }} slot
   * @param {{ status: string, event?: object }} state
   */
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

  /** Creează rezervarea pentru intervalele selectate; apoi, eventual, arată pop-up-ul de la super admin. */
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

  /** Anulează rezervarea mea aleasă în fereastra de confirmare. */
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

  /**
   * Schimbă ziua afișată și golește selecția (o selecție e mereu pentru o singură zi).
   *
   * @param {Date} date
   */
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

  /* Uscătoarele „primul venit, primul servit” nu au orar: se pornesc de pe cardul lor („Pornește acum”).
     Dacă cineva ajunge aici (link vechi, adresă scrisă de mână), îl trimitem înapoi la listă. */
  if (machine.type === 'dryer' && !settingsLoading && dryerStyle === DRYER_STYLES.FIRST_COME) {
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
            /* Rândul care conține ora de acum primește linia „acum” (doar azi). */
            const isNowRow = isToday && now >= slot.start && now < slot.end;
            const label = state.status === 'held' && state.hold?.name
              ? `Rezervat de ${state.hold.name}`
              : CELL_LABELS[styleKey];

            return (
              <div key={slot.key} className={`mc-row ${isNowRow ? 'mc-row--now' : ''}`}>
                <div className="mc-time">
                  <span>{format(slot.start, 'HH:mm')}</span>
                  <span className="mc-time-end">{format(slot.end, 'HH:mm')}</span>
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
