/**
 * @fileoverview Secțiunea „Dashboard”: statistici pe 7 zile, disponibilitatea aparatelor, emailurile de azi și
 * tabla cu programări (viitoare / în curs / finalizate).
 */
import { features } from '@rares/config/features';
import EmailUsageCard from '../cards/EmailUsageCard';
import { KanbanPlaceholder } from '../cards/KanbanCardSkeleton';
import { Val } from '@rares/components/ui/Skeleton/Skeleton';
import { t } from '@rares/i18n/i18n';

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

  // Fiecare bară depinde de altă încărcare: primele două de mașini (cămin), a treia de conturi.
  // Cât se încarcă, barele sunt goale (0%) în loc să arate o valoare greșită.
  const availabilityLoading = [caminLoading, caminLoading, usersLoading];

  return (
    <>
      <div className="adm__content">
        <div className="adm__hero-grid">
          <section className="adm__stats-card" data-tutorial="admin-dashboard-summary">
            <h2 className="adm__card-heading">{t('Statistici spălătorie')}</h2>

            <div className="adm__stats-grid">
              <div className="adm__stat-item">
                <strong className="adm__stat-num">
                  <Val loading={bookingsLoading}>{stats.recentTotal}</Val>
                </strong>
                <p className="adm__stat-sub">{t('Programări (7 zile)')}</p>
              </div>

              <div className="adm__stat-item">
                <strong className="adm__stat-num">
                  <Val loading={bookingsLoading}>{stats.recentDone}</Val>
                </strong>
                <p className="adm__stat-sub">{t('Finalizate (7 zile)')}</p>
              </div>

              <div className="adm__stat-item">
                <strong className="adm__stat-num">
                  <Val loading={caminLoading}>{features.maintenanceList ? stats.maintCount : machines.length}</Val>
                </strong>
                <p className="adm__stat-sub">
                  {features.maintenanceList ? t('Intervale mentenanță') : t('Echipamente active')}
                </p>
              </div>

              <div className="adm__stat-item">
                <strong className="adm__stat-num">
                  <Val loading={usersLoading}>{stats.pendingUsers}</Val>
                </strong>
                <p className="adm__stat-sub">{t('Conturi în așteptare')}</p>
              </div>
            </div>
          </section>

          <section className="adm__progress-card">
            <h2 className="adm__card-heading">{t('Disponibilitate sistem')}</h2>

            <ul className="adm__progress-legend">
              {stats.availability.map((item, i) => (
                <li key={item.label} className="adm__progress-legend-item">
                  <span>{t(item.label)}</span>
                  <strong className="adm__progress-legend-val">
                    <Val loading={availabilityLoading[i]} width="2.25rem">
                      {item.percent}%
                    </Val>
                  </strong>
                  <div className="adm__progress-track" aria-hidden="true">
                    <div
                      className="adm__progress-fill"
                      style={{ width: availabilityLoading[i] ? 0 : `${item.percent}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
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
              <h3 className="adm__kanban-title">{t('Viitoare')}</h3>
              <span className="adm__kanban-count">
                <Val loading={bookingsLoading} width="1rem">
                  {categorizedBookings.upcoming.length}
                </Val>
              </span>
            </div>

            <div className="adm__kanban-list">
              {categorizedBookings.upcoming.length === 0 ? (
                <KanbanPlaceholder loading={bookingsLoading}>{t('Nicio programare viitoare.')}</KanbanPlaceholder>
              ) : (
                categorizedBookings.upcoming.slice(0, 6).map((b) => renderBookingCard(b))
              )}
            </div>
          </div>

          <div className={`adm__kanban-col ${dashMobileCol !== 'in_progress' ? 'adm__kanban-col--mobile-hidden' : ''}`}>
            <div className="adm__kanban-head">
              <h3 className="adm__kanban-title">{t('În desfășurare')}</h3>
              <span className="adm__kanban-count">
                <Val loading={bookingsLoading} width="1rem">
                  {categorizedBookings.inProgress.length}
                </Val>
              </span>
            </div>

            <div className="adm__kanban-list">
              {categorizedBookings.inProgress.length === 0 ? (
                <KanbanPlaceholder loading={bookingsLoading}>
                  {t('Nicio mașină nu rulează în acest moment.')}
                </KanbanPlaceholder>
              ) : (
                categorizedBookings.inProgress.slice(0, 6).map((b) => renderBookingCard(b))
              )}
            </div>
          </div>

          <div className={`adm__kanban-col ${dashMobileCol !== 'completed' ? 'adm__kanban-col--mobile-hidden' : ''}`}>
            <div className="adm__kanban-head">
              <h3 className="adm__kanban-title">{t('Finalizate')}</h3>
              <span className="adm__kanban-count">
                <Val loading={bookingsLoading} width="1rem">
                  {categorizedBookings.completed.length}
                </Val>
              </span>
            </div>

            <div className="adm__kanban-list">
              {categorizedBookings.completed.length === 0 ? (
                <KanbanPlaceholder loading={bookingsLoading}>
                  {t('Nicio programare finalizată recent.')}
                </KanbanPlaceholder>
              ) : (
                categorizedBookings.completed.slice(0, 6).map((b) => renderBookingCard(b))
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
