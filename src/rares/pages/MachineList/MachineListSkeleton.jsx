/**
 * @fileoverview Pagina „Mașini” cât se încarcă datele căminului.
 *
 * Are aceeași structură ca `MachineList`: titlul „Mașini de spălat”, un carusel de carduri,
 * apoi titlul „Uscătoare” și caruselul lor. Titlurile sunt text fix, deci apar imediat;
 * în locul cardurilor reale stau `MachineCardSkeleton`-uri de aceeași mărime.
 *
 * Stă într-un fișier separat (nu în `MachineList.jsx`) ca să poată fi arătat și cât se
 * descarcă din rețea codul paginii (vezi `RouteSkeleton` din `AppShell`).
 */
import MachineCardSkeleton from '@rares/components/machines/MachineCard/MachineCardSkeleton';
import { SkeletonStatus } from '@rares/components/ui/Skeleton/Skeleton';
import { t } from '@rares/i18n/i18n';
import './MachineList.scss';

/**
 * Caruselul unei secțiuni, cu aceeași structură ca `MachineSlider` (carusel → slider → slide-uri):
 * pe telefon se derulează la fel, iar pe ecran mare cardurile stau pe rând.
 *
 * @param {{ count: number }} props Câte carduri gri să arate (numărul real de aparate nu se știe încă).
 * @returns {import('react').JSX.Element}
 */
const SliderSkeleton = ({ count }) => (
  <div className="machine-list__carousel">
    <div className="machine-list__slider">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="machine-list__slide">
          <MachineCardSkeleton />
        </div>
      ))}
    </div>
  </div>
);

/**
 * @returns {import('react').JSX.Element}
 */
const MachineListSkeleton = () => (
  <div className="machine-list" aria-busy="true">
    <SkeletonStatus />
    <section>
      <h2 className="machine-list__heading">{t('Mașini de spălat')}</h2>
      <SliderSkeleton count={3} />
    </section>
    <section>
      <h2 className="machine-list__heading">{t('Uscătoare')}</h2>
      <SliderSkeleton count={2} />
    </section>
  </div>
);

export default MachineListSkeleton;
