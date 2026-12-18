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
import MachineCard from '@/components/machines/MachineCard/MachineCard';
import MachineListSkeleton from './MachineListSkeleton';
import { useMachines } from '@/hooks/useMachines';
import { useSettings } from '@/hooks/useSettings';
import { useHolds } from '@/hooks/useHolds';
import { DRYER_STYLES } from '@/models/settingsModel';
import './MachineList.scss';
import { t } from '@/i18n/i18n';

/**
 * Câte carduri se văd deodată, măsurat din ce a desenat browserul.
 * `+ 0.05` acoperă rotunjirile: 2.98 carduri înseamnă, de fapt, 3.
 *
 * @param {HTMLElement} container Zona care se derulează.
 * @returns {number} Cel puțin 1.
 */
const cardsPerView = (container) => {
  const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
  const cardWidth = container.firstElementChild.getBoundingClientRect().width;
  return Math.max(1, Math.floor((container.clientWidth + gap) / (cardWidth + gap) + 0.05));
};

/**
 * Cât trebuie derulat ca un card să ajungă la locul lui: în mijloc dacă se vede unul singur (telefon),
 * la marginea din stânga dacă se văd mai multe. La fel e setat și `scroll-snap-align` în CSS.
 *
 * @param {HTMLElement} container
 * @param {number} index
 * @param {number} perView
 * @returns {number} Poziția, în pixeli, fără să treacă de capetele listei.
 */
const scrollLeftFor = (container, index, perView) => {
  const card = container.children[index];
  const centering = perView === 1 ? (container.clientWidth - card.offsetWidth) / 2 : 0;
  const max = container.scrollWidth - container.clientWidth;
  return Math.max(0, Math.min(max, card.offsetLeft - centering));
};

/**
 * Carusel orizontal, la fel pe orice ecran: săgeți stânga/dreapta, derulare cu degetul și puncte dedesubt.
 *
 * CE FACE CSS-ul ȘI CE FACE REACT?
 * Câte carduri încap pe rând hotărăște CSS-ul (`MachineList.scss`): 1 pe telefon, 3 pe laptop, mai multe pe
 * ecrane mari. Tot browserul derulează și „prinde” cardul la margine (`scroll-snap`).
 * Aici doar MĂSURĂM rezultatul: câte carduri se văd, la care suntem și dacă mai e ceva de văzut. Așa, dacă
 * schimbi numărul de carduri în CSS, săgețile și punctele se potrivesc singure.
 *
 * O PAGINĂ = cardurile care se văd deodată. O săgeată trece la pagina următoare, iar fiecare punct e o pagină.
 * Dacă toate cardurile încap, nu e nimic de derulat, deci săgețile și punctele nu apar.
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
  /** `first` = primul card vizibil, `perView` = câte se văd deodată, `atEnd` = nu mai e nimic la dreapta. */
  const [view, setView] = useState({ first: 0, perView: 1, atEnd: true });
  const isDryer = items[0]?.type === 'dryer';

  /** Măsoară caruselul. Ține minte rezultatul doar dacă s-a schimbat, ca derularea să nu redeseneze degeaba. */
  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container?.firstElementChild) return;

    const perView = cardsPerView(container);
    let first = 0;
    let minDistance = Infinity;
    Array.from(container.children).forEach((_, i) => {
      const distance = Math.abs(container.scrollLeft - scrollLeftFor(container, i, perView));
      // `- 1`: ultimele carduri au aceeași poziție (capătul listei); îl păstrăm pe primul dintre ele.
      if (distance < minDistance - 1) {
        minDistance = distance;
        first = i;
      }
    });
    const atEnd = container.scrollLeft >= container.scrollWidth - container.clientWidth - 2;

    setView((old) =>
      old.first === first && old.perView === perView && old.atEnd === atEnd ? old : { first, perView, atEnd },
    );
  }, []);

  // `ResizeObserver` ne anunță când caruselul își schimbă lățimea (fereastră redimensionată, telefon rotit).
  // Cheamă funcția și o dată la pornire, deci face și prima măsurare.
  useEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [items.length, measure]);

  /**
   * Derulează lin până la un card.
   *
   * @param {number} index
   */
  const goTo = (index) => {
    const container = containerRef.current;
    const clamped = Math.max(0, Math.min(items.length - 1, index));
    container.scrollTo({ left: scrollLeftFor(container, clamped, view.perView), behavior: 'smooth' });
  };

  const pageCount = Math.ceil(items.length / view.perView);
  const activePage = view.atEnd ? pageCount - 1 : Math.min(pageCount - 1, Math.round(view.first / view.perView));
  const canScroll = pageCount > 1;

  /**
   * Clasa CSS a unui punct, după distanța față de pagina activă: cu cât e mai departe, cu atât e mai mic.
   *
   * @param {number} page
   * @returns {string}
   */
  const dotClass = (page) => {
    const distance = Math.abs(page - activePage);
    if (distance === 0) return 'machine-list__dot--active';
    if (distance === 1) return 'machine-list__dot--near';
    if (distance === 2) return 'machine-list__dot--mid';
    return 'machine-list__dot--far';
  };

  return (
    <>
      <div className="machine-list__carousel">
        {canScroll && (
          <button
            type="button"
            onClick={() => goTo(view.first - view.perView)}
            disabled={view.first === 0}
            aria-label={t(isDryer ? 'Uscătorul anterior' : 'Mașina anterioară')}
            className="machine-list__arrow machine-list__arrow--prev"
          >
            <FiChevronLeft size={22} aria-hidden="true" />
          </button>
        )}

        <div ref={containerRef} onScroll={measure} className="machine-list__slider">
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

        {canScroll && (
          <button
            type="button"
            onClick={() => goTo(view.first + view.perView)}
            disabled={view.atEnd}
            aria-label={t(isDryer ? 'Uscătorul următor' : 'Mașina următoare')}
            className="machine-list__arrow machine-list__arrow--next"
          >
            <FiChevronRight size={22} aria-hidden="true" />
          </button>
        )}
      </div>

      {canScroll && (
        // Butoane simple, nu `role="tab"`: la un click pe un tab, `ScrollToTop` duce pagina sus.
        <div className="machine-list__dots" role="group" aria-label={t('Poziția în listă')}>
          {Array.from({ length: pageCount }, (_, page) => (
            <button
              key={page}
              type="button"
              aria-current={page === activePage ? 'true' : undefined}
              aria-label={t('Pagina {page} din {total}', { page: page + 1, total: pageCount })}
              onClick={() => goTo(page * view.perView)}
              className={`machine-list__dot ${dotClass(page)}`}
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
      <h1 className="sr-only">{t('Rezervă o mașină de spălat sau un uscător')}</h1>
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
