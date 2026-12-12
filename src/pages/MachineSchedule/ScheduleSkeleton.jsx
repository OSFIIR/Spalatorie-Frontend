/**
 * @fileoverview Orarul unei mașini cât se încarcă datele căminului (programul, mașinile).
 *
 * Folosește aceeași structură și aceleași clase ca `MachineSchedule`:
 * - sus: butonul „Înapoi” (funcționează deja) și numele mașinii;
 * - bara cu ziua: data de azi se știe fără server, deci apare imediat;
 * - tabelul: antetul real și rânduri de 48px, cu ora și starea intervalului în gri.
 *
 * Numele mașinii îl aflăm din adresă: `/masini/M2` → „Mașina 2”, `/masini/U1` → „Uscător 1”.
 * (Aceeași regulă ca în `api/machinesApi.js`.) Lista de intervale nu o știm (depinde de programul
 * căminului), așa că arătăm un număr fix de rânduri.
 */
import { useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { format } from 'date-fns';
import { Skeleton, SkeletonStatus } from '@/components/ui/Skeleton/Skeleton';
import MachineIcon from '@/components/machines/MachineIcon/MachineIcon';
import { dateLocale, t } from '@/i18n/i18n';
import './MachineSchedule.scss';

/** Câte rânduri gri arătăm în tabel (cât încape, de obicei, pe un ecran). */
const SKELETON_ROWS = 10;

/**
 * Celula de stare a unui interval, în gri. O folosește și `MachineSchedule` când orele
 * sunt deja cunoscute, dar programările încă nu au venit (nu știm dacă e liber sau ocupat).
 *
 * @returns {import('react').JSX.Element}
 */
export const CellSkeleton = () => (
  <div className="mc-cell mc-cell--skeleton" aria-hidden="true">
    <Skeleton width="45%" height="0.875rem" />
  </div>
);

/**
 * @param {string | undefined} machineId Ex. `M2` sau `U1`.
 * @returns {{ name: string | null, type: 'washer' | 'dryer' | null }}
 */
function machineFromId(machineId) {
  const match = /^([MU])(\d+)$/.exec(machineId ?? '');
  if (!match) return { name: null, type: null };
  const n = Number(match[2]);
  return match[1] === 'M'
    ? { name: t('Mașina {n}', { n }), type: 'washer' }
    : { name: t('Uscător {n}', { n }), type: 'dryer' };
}

/**
 * @param {object} props
 * @param {string} [props.machineId] Id-ul mașinii, dat din afară când scheletul e arătat în
 *   afara rutei `/masini/:machineId` (atunci `useParams()` nu-l cunoaște, vezi `RouteSkeleton`).
 * @returns {import('react').JSX.Element}
 */
const ScheduleSkeleton = ({ machineId: machineIdProp }) => {
  const params = useParams();
  const machineId = machineIdProp ?? params.machineId;
  const navigate = useNavigate();
  const { name, type } = machineFromId(machineId);
  const today = new Date();

  return (
    <div className="mc-root" aria-busy="true">
      <SkeletonStatus />
      <div className="mc-top">
        <button className="mc-back" onClick={() => navigate('/')} aria-label={t('Înapoi')}>
          <FiArrowLeft size={18} />
          <span className="mc-back-label">{t('Înapoi')}</span>
        </button>
        <h2 className="mc-title">
          {name ?? <Skeleton inline width="8rem" height="1.5rem" className="skeleton--on-bg" />}
          {type && <MachineIcon type={type} size={24} className="mc-title-icon" />}
        </h2>
      </div>

      {/* Săgețile de zi rămân inactive: fără programul căminului nu știm până când se poate merge. */}
      <div className="mc-daynav">
        <button className="mc-daynav-btn" disabled aria-label={t('Ziua anterioară')}>
          <FiChevronLeft size={24} />
        </button>
        <div className="mc-daynav-label">
          <span className="mc-daynav-day">{format(today, 'EEEE', { locale: dateLocale() })}</span>
          <span className="mc-daynav-date">{format(today, 'dd MMMM', { locale: dateLocale() })}</span>
        </div>
        <button className="mc-daynav-btn" disabled aria-label={t('Ziua următoare')}>
          <FiChevronRight size={24} />
        </button>
      </div>

      <div className="mc-today-wrap" />

      <div className="mc-table">
        <div className="mc-head">
          <div>{t('Interval orar')}</div>
          <div className="mc-head-machine">{name ?? ''}</div>
        </div>
        <div className="mc-body">
          {Array.from({ length: SKELETON_ROWS }, (_, i) => (
            <div key={i} className="mc-row">
              <div className="mc-time">
                <Skeleton width="6rem" height="0.875rem" />
              </div>
              <CellSkeleton />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ScheduleSkeleton;
