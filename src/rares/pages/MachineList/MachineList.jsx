/**
 * @fileoverview Pagina principală (`/`): mașinile de spălat și uscătoarele căminului, fiecare cu statusul ei.
 *
 * La click pe o mașină navigăm la `/masini/M1`. Trimitem și obiectul mașinii în `state`-ul navigării,
 * ca orarul să-i poată afișa numele imediat, înainte să vină datele.
 *
 * USCĂTOARELE
 * Dacă adminul a ales „primul venit, primul servit” (`dryerStyle === 'FIRST_COME'` din setări), cardurile
 * uscătoarelor nu mai duc la orar: au butonul „Pornește acum” (vezi `MachineCard`). Mașinile de spălat rămân la fel.
 *
 * Tot atunci citim și hold-urile (vezi `hooks/useHolds.js`): când alt student are deschisă fereastra
 * „Pornește acum” la un uscător, cardul acelui uscător se blochează pentru ceilalți, live.
 * Le cerem o singură dată aici, nu în fiecare card, ca să nu facem câte o cerere pentru fiecare uscător.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import MachineCard from '@rares/components/machines/MachineCard/MachineCard';
import MachineListSkeleton from './MachineListSkeleton';
import { useMachines } from '@rares/hooks/useMachines';
import { useSettings } from '@rares/hooks/useSettings';
import { useHolds } from '@rares/hooks/useHolds';
import { DRYER_STYLES } from '@rares/models/settingsModel';
import './MachineList.scss';
import { t } from '@rares/i18n/i18n';

/**
 * Slider orizontal cu indicator de poziție (cercuri, ca la Instagram).
 * Cercul activ e mai mare și mai opac, cele vecine puțin mai mici, cele îndepărtate și mai mici,
 * ca să arate unde ești față de restul.
 *
 * Derularea o face browserul (CSS `overflow-x` + `scroll-snap`). Noi doar aflăm ce card e în centru,
 * ca să evidențiem cercul potrivit, și derulăm la click pe un cerc.
 *
 * @param {object} props
 * @param {Array<{ id: string }>} props.items Mașinile de afișat.
 * @param {(machine: object) => void} props.onSelectMachine
 * @param {boolean} [props.firstCome] Cardurile sunt uscătoare în modul „primul venit, primul servit”.
 * @param {{ openMinutes: number, closeMinutes: number, maxDryerSlotsPerDay: number }} [props.settings] Programul
 *   căminului și limita zilnică la uscătoare (pentru „Pornește acum”).
 * @param {Array<object>} [props.holds] Hold-urile tuturor din cămin (vezi `hooks/useHolds.js`).
 */
const MachineSlider = ({ items, onSelectMachine, firstCome = false, settings = null, holds = [] }) => {
  const containerRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const isDryer = items[0]?.type === 'dryer';

  /** Află ce card e cel mai aproape de centrul zonei vizibile. */
  const updateActiveIndex = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const center = container.scrollLeft + container.clientWidth / 2;
    let closest = 0;
    let minDistance = Infinity;

    Array.from(container.children).forEach((child, i) => {
      const childCenter = child.offsetLeft + child.offsetWidth / 2;
      const distance = Math.abs(center - childCenter);
      if (distance < minDistance) {
        minDistance = distance;
        closest = i;
      }
    });

    setActiveIndex(closest);
  }, []);

  useEffect(() => {
    updateActiveIndex();
    window.addEventListener('resize', updateActiveIndex);
    return () => window.removeEventListener('resize', updateActiveIndex);
  }, [items.length, updateActiveIndex]);

  /**
   * Derulează lin până când cardul ales ajunge în centru.
   *
   * @param {number} index
   */
  const goTo = (index) => {
    const clamped = Math.max(0, Math.min(items.length - 1, index));
    const container = containerRef.current;
    const child = container?.children[clamped];
    if (!child) return;
    container.scrollTo({
      left: child.offsetLeft - (container.clientWidth - child.offsetWidth) / 2,
      behavior: 'smooth',
    });
  };

  /**
   * Clasa CSS a unui cerc, după distanța față de cardul activ.
   *
   * @param {number} i
   * @returns {string}
   */
  const dotClass = (i) => {
    const distance = Math.abs(i - activeIndex);
    if (distance === 0) return 'machine-list__dot--active';
    if (distance === 1) return 'machine-list__dot--near';
    if (distance === 2) return 'machine-list__dot--mid';
    return 'machine-list__dot--far';
  };

  const canPrev = activeIndex > 0;
  const canNext = activeIndex < items.length - 1;

  return (
    <>
      <div className="machine-list__carousel">
        {items.length > 1 && (
          <button
            type="button"
            onClick={() => goTo(activeIndex - 1)}
            disabled={!canPrev}
            aria-label={t(isDryer ? 'Uscătorul anterior' : 'Mașina anterioară')}
            className="machine-list__arrow machine-list__arrow--prev"
          >
            <FiChevronLeft size={22} aria-hidden="true" />
          </button>
        )}

        <div ref={containerRef} onScroll={updateActiveIndex} className="machine-list__slider">
          {items.map((machine) => (
            <div key={machine.id} className="machine-list__slide">
              <MachineCard
                machine={machine}
                onSelect={() => onSelectMachine(machine)}
                firstCome={firstCome}
                settings={settings}
                holds={holds}
              />
            </div>
          ))}
        </div>

        {items.length > 1 && (
          <button
            type="button"
            onClick={() => goTo(activeIndex + 1)}
            disabled={!canNext}
            aria-label={t(isDryer ? 'Uscătorul următor' : 'Mașina următoare')}
            className="machine-list__arrow machine-list__arrow--next"
          >
            <FiChevronRight size={22} aria-hidden="true" />
          </button>
        )}
      </div>

      {items.length > 1 && (
        <div className="machine-list__dots" role="tablist" aria-label={t('Poziția în listă')}>
          {items.map((machine, i) => (
            <button
              key={machine.id}
              type="button"
              role="tab"
              aria-selected={i === activeIndex}
              aria-label={`Mergi la elementul ${i + 1} din ${items.length}`}
              onClick={() => goTo(i)}
              className={`machine-list__dot ${dotClass(i)}`}
            />
          ))}
        </div>
      )}
    </>
  );
};

/**
 * @returns {import('react').JSX.Element}
 */
const MachineList = () => {
  const navigate = useNavigate();
  const { machines, loading } = useMachines();
  const settings = useSettings();
  const dryersFirstCome = settings.dryerStyle === DRYER_STYLES.FIRST_COME;
  // Hold-urile contează aici doar pentru „Pornește acum”, deci le cerem doar în modul ăsta.
  const holds = useHolds(dryersFirstCome);

  const handleSelectMachine = (machine) => {
    navigate(`/masini/${machine.id}`, { state: { machine } });
  };

  // Cât vin datele căminului: aceeași pagină, cu carduri gri în locul mașinilor.
  if (loading) return <MachineListSkeleton />;

  const washers = machines.filter((m) => m.type === 'washer');
  const dryers = machines.filter((m) => m.type === 'dryer');

  return (
    <div className="machine-list">
      <section data-tutorial="washer-machine-list">
        <h2 className="machine-list__heading">{t('Mașini de spălat')}</h2>
        {washers.length > 0 ? (
          <MachineSlider items={washers} onSelectMachine={handleSelectMachine} settings={settings} />
        ) : (
          <p className="machine-list__empty">{t('nu exista')}</p>
        )}
      </section>

      <section data-tutorial="dryer-machine-list">
        <h2 className="machine-list__heading">{t('Uscătoare')}</h2>
        {dryers.length > 0 ? (
          <MachineSlider
            items={dryers}
            onSelectMachine={handleSelectMachine}
            firstCome={dryersFirstCome}
            settings={settings}
            holds={holds}
          />
        ) : (
          <p className="machine-list__empty">{t('nu exista')}</p>
        )}
      </section>
    </div>
  );
};

export default MachineList;
