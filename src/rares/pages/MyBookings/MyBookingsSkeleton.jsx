/**
 * @fileoverview Pagina „Rezervările mele” cât se încarcă rezervările.
 *
 * DE CE: în loc de un ecran gol sau un cerc care se învârte, utilizatorul vede deja forma
 * paginii: titlul, cele două tab-uri și câteva carduri gri exact cât cele reale. Când vin
 * datele, cardurile gri sunt înlocuite de cele adevărate fără ca pagina să „sară”.
 *
 * CUM: folosește aceleași clase CSS ca `MyBookings` (`my-bookings__card`, `__card-top` ...),
 * deci are aceleași margini, colțuri și umbre. Doar valorile care vin de pe server (numele
 * mașinii, ora, butonul) sunt înlocuite cu `Skeleton`. Textele fixe (titlul, numele tab-urilor)
 * apar imediat, pentru că nu depind de nicio încărcare.
 *
 * Stă într-un fișier separat ca să poată fi arătat și cât se descarcă din rețea codul
 * paginii (vezi `RouteSkeleton` din `AppShell`).
 */
import SegmentedTabs from '@rares/components/ui/SegmentedTabs/SegmentedTabs';
import { Skeleton, SkeletonStatus } from '@rares/components/ui/Skeleton/Skeleton';
import { t } from '@rares/i18n/i18n';
import './MyBookings.scss';

/** Câte carduri gri arătăm: destul cât să umple ecranul unui telefon. */
const SKELETON_CARDS = 3;

/**
 * Un card de rezervare gol, cu aceeași structură ca cel real din `MyBookings`:
 * iconița mașinii în stânga, numele și ora în dreapta, iar dedesubt butonul de anulare.
 *
 * @returns {import('react').JSX.Element}
 */
const BookingCardSkeleton = () => (
  <li className="my-bookings__card">
    <div className="my-bookings__card-top">
      {/* Cercul iconiței rămâne (are deja fundalul lui), doar fără desen înăuntru. */}
      <div className="my-bookings__card-icon" />
      <div className="my-bookings__card-info">
        <h3 className="my-bookings__card-name">
          <Skeleton width="7rem" height="1em" />
        </h3>
        <p className="my-bookings__card-time">
          <Skeleton width="9rem" height="0.9em" />
        </p>
      </div>
    </div>
    <Skeleton height="2.5rem" radius="0.75rem" className="my-bookings__card-btn-skeleton" />
  </li>
);

/**
 * Scheletul tab-ului „Statistici”: două dale cu cifre și graficul cu bare.
 * Etichetele dalelor sunt text fix, deci apar; cifrele sunt gri.
 *
 * @returns {import('react').JSX.Element}
 */
const StatsSkeleton = () => (
  <>
    <div className="my-bookings__stats-grid">
      {[t('Timp total folosit'), t('Rezervări folosite')].map((label) => (
        <div key={label} className="my-bookings__stat-tile">
          <p className="my-bookings__stat-label">{label}</p>
          <p className="my-bookings__stat-value">
            <Skeleton width="4rem" height="1em" />
          </p>
        </div>
      ))}
    </div>
    <div className="my-bookings__chart">
      <div className="my-bookings__chart-header">
        <h3 className="my-bookings__chart-title">{t('Ore folosite per mașină')}</h3>
      </div>
      <ul className="my-bookings__chart-list">
        {Array.from({ length: 3 }, (_, i) => (
          <li key={i}>
            <div className="my-bookings__chart-row-head">
              <Skeleton width="6rem" height="0.9em" />
              <Skeleton width="2.5rem" height="0.9em" />
            </div>
            <div className="my-bookings__chart-track" />
          </li>
        ))}
      </ul>
    </div>
  </>
);

/**
 * Pagina „Rezervările mele” în timpul încărcării.
 *
 * @param {object} props
 * @param {string} [props.tab='upcoming'] Tab-ul ales; dacă utilizatorul schimbă tab-ul în timp
 *   ce se încarcă, scheletul arată forma tab-ului ales.
 * @param {(tab: string) => void} [props.onTabChange] Schimbă tab-ul. Lipsește când scheletul e
 *   arătat cât se descarcă codul paginii (atunci tab-urile nu fac nimic).
 * @returns {import('react').JSX.Element}
 */
const MyBookingsSkeleton = ({ tab = 'upcoming', onTabChange = () => {} }) => (
  <div className="my-bookings">
    <SkeletonStatus />
    <h2 className="my-bookings__title">{t('Rezervările mele')}</h2>

    <SegmentedTabs
      label={t('Rezervări și statistici')}
      value={tab}
      onChange={onTabChange}
      options={[
        { value: 'upcoming', label: 'Programări' },
        { value: 'stats', label: 'Statistici' },
      ]}
    />

    {tab === 'upcoming' ? (
      <section>
        <h3 className="my-bookings__day-heading">
          <Skeleton width="8rem" height="0.9em" />
        </h3>
        <ul className="my-bookings__list">
          {Array.from({ length: SKELETON_CARDS }, (_, i) => (
            <BookingCardSkeleton key={i} />
          ))}
        </ul>
      </section>
    ) : (
      <StatsSkeleton />
    )}
  </div>
);

export default MyBookingsSkeleton;
