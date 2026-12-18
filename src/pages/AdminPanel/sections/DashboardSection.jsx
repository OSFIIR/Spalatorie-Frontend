/**
 * @fileoverview Secțiunea „Dashboard”: statistici pe 7 zile, inelele de disponibilitate, emailurile de azi și
 * tabla cu programări (viitoare / în curs / finalizate).
 */
import { features } from '@/config/features';
import { FiCalendar, FiCheck, FiPlus, FiTool } from 'react-icons/fi';
import EmailUsageCard from '../cards/EmailUsageCard';
import ConcentricRings from '../cards/ConcentricRings';
import { KanbanPlaceholder } from '../cards/KanbanCardSkeleton';
import { Val } from '@/components/ui/Skeleton/Skeleton';
import { t } from '@/i18n/i18n';

/**
 * @param {{ admin: object }} props Starea și acțiunile panoului, adunate în `AdminPanel.jsx`.
 * @returns {import('react').JSX.Element}
 */
export default function DashboardSection({ admin }) {
  const {
    categorizedBookings,
    dashMobileCol,
    machines,
    renderBookingCard,
    setDashMobileCol,
    stats,
    bookingsLoading,
    caminLoading,
    usersLoading,
  } = admin;

  // Fiecare inel depinde de altă încărcare: primele două de mașini (cămin), al treilea de conturi.
  const ringsLoading = [caminLoading, caminLoading, usersLoading];
  // Cât se încarcă, inelele pornesc goale (0%) în loc să arate o valoare greșită.
  const rings = stats.rings.map((ring, i) => (ringsLoading[i] ? { ...ring, percent: 0 } : ring));

  return (
    <>
      <div className="adm__content">
        <div className="adm__hero-grid">
          <section className="adm__stats-card" data-tutorial="admin-dashboard-summary">
            <h2 className="adm__card-heading">{t('Statistici spălătorie')}</h2>

            <div className="adm__stats-grid">
              <div className="adm__stat-item">
                <div className="adm__stat-top">
                  <span className="adm__stat-circle adm__stat-circle--cyan">
                    <FiCalendar size={18} />
                  </span>
                  <strong className="adm__stat-num">
                    <Val loading={bookingsLoading}>{stats.recentTotal}</Val>
                  </strong>
                </div>
                <div className="adm__stat-info">
                  <p className="adm__stat-value">
                    <Val loading={bookingsLoading} width="6rem">
                      {t('{count} Programări', { count: stats.recentTotal })}
                    </Val>
                  </p>
                  <p className="adm__stat-sub">{t('Programări (7 zile)')}</p>
                </div>
              </div>

              <div className="adm__stat-item">
                <div className="adm__stat-top">
                  <span className="adm__stat-circle adm__stat-circle--purple">
                    <FiCheck size={18} />
                  </span>
                  <strong className="adm__stat-num">
                    <Val loading={bookingsLoading}>{stats.recentDone}</Val>
                  </strong>
                </div>
                <div className="adm__stat-info">
                  <p className="adm__stat-value">
                    <Val loading={bookingsLoading} width="6rem">
                      {t('{count} Finalizate', { count: stats.recentDone })}
                    </Val>
                  </p>
                  <p className="adm__stat-sub">{t('Finalizate (7 zile)')}</p>
                </div>
              </div>

              <div className="adm__stat-item">
                <div className="adm__stat-top">
                  <span className="adm__stat-circle adm__stat-circle--mint">
                    <FiTool size={18} />
                  </span>
                  <strong className="adm__stat-num">
                    <Val loading={caminLoading}>{features.maintenanceList ? stats.maintCount : machines.length}</Val>
                  </strong>
                </div>
                <div className="adm__stat-info">
                  <p className="adm__stat-value">
                    <Val loading={caminLoading} width="6rem">
                      {features.maintenanceList
                        ? t('{count} Mentenanțe', { count: stats.maintCount })
                        : t('{count} Mașini și uscătoare', { count: machines.length })}
                    </Val>
                  </p>
                  <p className="adm__stat-sub">
                    {features.maintenanceList ? t('Intervale mentenanță') : t('Echipamente active')}
                  </p>
                </div>
              </div>

              <div className="adm__stat-item">
                <div className="adm__stat-top">
                  <span className="adm__stat-circle adm__stat-circle--pink">
                    <FiPlus size={18} />
                  </span>
                  <strong className="adm__stat-num">
                    <Val loading={usersLoading}>{stats.pendingUsers}</Val>
                  </strong>
                </div>
                <div className="adm__stat-info">
                  <p className="adm__stat-value">
                    <Val loading={usersLoading} width="6rem">
                      {t('{count} Conturi', { count: stats.pendingUsers })}
                    </Val>
                  </p>
                  <p className="adm__stat-sub">{t('Conturi în așteptare')}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="adm__progress-card">
            <h2 className="adm__card-heading">{t('Disponibilitate sistem')}</h2>

            <div className="adm__progress-body">
              <ul className="adm__progress-legend">
                {rings.map((ring, i) => (
                  <li key={ring.label} className="adm__progress-legend-item">
                    <span className="adm__progress-legend-label">
                      <span className={`adm__progress-dot adm__ring--${ring.tone}`} />
                      {t(ring.label)}
                    </span>
                    <strong className="adm__progress-legend-val">
                      <Val loading={ringsLoading[i]} width="2.25rem">
                        {ring.percent}%
                      </Val>
                    </strong>
                  </li>
                ))}
              </ul>

              <ConcentricRings items={rings} />
            </div>
          </section>
        </div>

        {/* Consumul de emailuri Gmail al căminului (vezi EmailUsageCard.jsx) */}
        <EmailUsageCard />

        {/* Selector mobil */}
        <div className="adm__mobile-section-bar">
          <h2 className="adm__mobile-section-title">{t('Programări')}</h2>
          <div className="adm__mobile-seg" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={dashMobileCol === 'upcoming'}
              onClick={() => setDashMobileCol('upcoming')}
              className={`adm__mobile-seg-btn ${dashMobileCol === 'upcoming' ? 'adm__mobile-seg-btn--active' : ''}`}
            >
              Viitoare ({categorizedBookings.upcoming.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={dashMobileCol === 'in_progress'}
              onClick={() => setDashMobileCol('in_progress')}
              className={`adm__mobile-seg-btn ${dashMobileCol === 'in_progress' ? 'adm__mobile-seg-btn--active' : ''}`}
            >
              {t('În curs ({count})', { count: categorizedBookings.inProgress.length })}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={dashMobileCol === 'completed'}
              onClick={() => setDashMobileCol('completed')}
              className={`adm__mobile-seg-btn ${dashMobileCol === 'completed' ? 'adm__mobile-seg-btn--active' : ''}`}
            >
              Final ({categorizedBookings.completed.length})
            </button>
          </div>
        </div>

        {/* Board Kanban pe 3 coloane */}
        <div className="adm__kanban" data-tutorial="admin-dashboard-bookings">
          <div className={`adm__kanban-col ${dashMobileCol !== 'upcoming' ? 'adm__kanban-col--mobile-hidden' : ''}`}>
            <div className="adm__kanban-head">
              <span className="adm__shape adm__shape--triangle-purple" />
              <h2 className="adm__kanban-title">{t('Viitoare')}</h2>
              <span className="adm__kanban-count">
                <Val loading={bookingsLoading} width="1rem">
                  {categorizedBookings.upcoming.length}
                </Val>
              </span>
            </div>

            <div className="adm__kanban-list">
              {categorizedBookings.upcoming.length === 0 ? (
                <KanbanPlaceholder loading={bookingsLoading} accentClass="adm__kcard--purple">
                  {t('Nicio programare viitoare.')}
                </KanbanPlaceholder>
              ) : (
                categorizedBookings.upcoming.slice(0, 6).map((b) => renderBookingCard(b, 'adm__kcard--purple'))
              )}
            </div>
          </div>

          <div className={`adm__kanban-col ${dashMobileCol !== 'in_progress' ? 'adm__kanban-col--mobile-hidden' : ''}`}>
            <div className="adm__kanban-head">
              <span className="adm__shape adm__shape--circle-cyan" />
              <h2 className="adm__kanban-title">{t('În desfășurare')}</h2>
              <span className="adm__kanban-count">
                <Val loading={bookingsLoading} width="1rem">
                  {categorizedBookings.inProgress.length}
                </Val>
              </span>
            </div>

            <div className="adm__kanban-list">
              {categorizedBookings.inProgress.length === 0 ? (
                <KanbanPlaceholder loading={bookingsLoading} accentClass="adm__kcard--cyan">
                  {t('Nicio mașină nu rulează în acest moment.')}
                </KanbanPlaceholder>
              ) : (
                categorizedBookings.inProgress.slice(0, 6).map((b) => renderBookingCard(b, 'adm__kcard--cyan'))
              )}
            </div>
          </div>

          <div className={`adm__kanban-col ${dashMobileCol !== 'completed' ? 'adm__kanban-col--mobile-hidden' : ''}`}>
            <div className="adm__kanban-head">
              <span className="adm__shape adm__shape--star-mint" />
              <h2 className="adm__kanban-title">{t('Finalizate')}</h2>
              <span className="adm__kanban-count">
                <Val loading={bookingsLoading} width="1rem">
                  {categorizedBookings.completed.length}
                </Val>
              </span>
            </div>

            <div className="adm__kanban-list">
              {categorizedBookings.completed.length === 0 ? (
                <KanbanPlaceholder loading={bookingsLoading} accentClass="adm__kcard--mint">
                  {t('Nicio programare finalizată recent.')}
                </KanbanPlaceholder>
              ) : (
                categorizedBookings.completed.slice(0, 6).map((b) => renderBookingCard(b, 'adm__kcard--mint'))
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
