/**
 * @fileoverview Secțiunea „Programări”: căutare, filtre și lista tuturor rezervărilor.
 */
import { FiArrowDown, FiArrowUp, FiSearch } from 'react-icons/fi';
import { KanbanPlaceholder } from '../cards/KanbanCardSkeleton';
import ShowMoreList from '@rares/components/ui/ShowMoreList/ShowMoreList';
import { Val } from '@rares/components/ui/Skeleton/Skeleton';
import { t } from '@rares/i18n/i18n';

/**
 * @param {{ admin: object }} props Starea și acțiunile panoului, adunate în `AdminPanel.jsx`.
 * @returns {import('react').JSX.Element}
 */
export default function BookingsSection({ admin }) {
  const {
    allBookings,
    bookingSearch,
    bookingsSubFilter,
    categorizedBookings,
    filteredBookings,
    renderBookingCard,
    setBookingSearch,
    setBookingsSubFilter,
    setSortDesc,
    sortDesc,
    bookingsLoading,
  } = admin;

  return (
    <>
      <div className="adm__content" data-tutorial="admin-booking-list">
        <div className="adm__toolbar" data-tutorial="admin-booking-filters">
          <div className="adm__search-box">
            <FiSearch size={16} className="adm__search-icon" />
            <input
              type="text"
              placeholder={t('Caută programare (nume, cameră, mașină, dată, motiv)...')}
              value={bookingSearch}
              onChange={(e) => setBookingSearch(e.target.value)}
              className="adm__search-input"
            />
          </div>

          <div className="adm__filter-pills">
            {[
              { id: 'all', label: t('Toate'), count: allBookings.length },
              { id: 'in_progress', label: t('În curs'), count: categorizedBookings.inProgress.length },
              { id: 'upcoming', label: t('Viitoare'), count: categorizedBookings.upcoming.length },
              { id: 'completed', label: t('Finalizate'), count: categorizedBookings.completed.length },
              { id: 'cancelled', label: t('Anulate'), count: categorizedBookings.cancelled.length },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBookingsSubFilter(tab.id)}
                className={`adm__pill ${bookingsSubFilter === tab.id ? 'adm__pill--active' : ''}`}
              >
                <span>{tab.label}</span>
                <span className="adm__pill-count">{tab.count}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => setSortDesc((d) => !d)}
              className="adm__pill"
              title={t('Schimbă ordinea cronologică')}
            >
              Data{' '}
              {sortDesc ? <FiArrowDown size={14} aria-hidden="true" /> : <FiArrowUp size={14} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {bookingsSubFilter === 'all' && !bookingSearch.trim() ? (
          <div className="adm__kanban">
            <div className="adm__kanban-col">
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
                  <ShowMoreList items={categorizedBookings.upcoming} renderItem={(b) => renderBookingCard(b, true)} />
                )}
              </div>
            </div>

            <div className="adm__kanban-col">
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
                    {t('Nicio programare în desfășurare.')}
                  </KanbanPlaceholder>
                ) : (
                  <ShowMoreList items={categorizedBookings.inProgress} renderItem={(b) => renderBookingCard(b, true)} />
                )}
              </div>
            </div>

            <div className="adm__kanban-col">
              <div className="adm__kanban-head">
                <h3 className="adm__kanban-title">{t('Finalizate & anulate')}</h3>
                <span className="adm__kanban-count">
                  <Val loading={bookingsLoading} width="1rem">
                    {categorizedBookings.completed.length + categorizedBookings.cancelled.length}
                  </Val>
                </span>
              </div>
              <div className="adm__kanban-list">
                {categorizedBookings.completed.length === 0 && categorizedBookings.cancelled.length === 0 ? (
                  <KanbanPlaceholder loading={bookingsLoading}>{t('Nicio programare în istoric.')}</KanbanPlaceholder>
                ) : (
                  <ShowMoreList
                    items={[...categorizedBookings.completed, ...categorizedBookings.cancelled]}
                    renderItem={(b) => renderBookingCard(b, true)}
                  />
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="adm__cards-grid">
            {filteredBookings.length === 0 ? (
              <KanbanPlaceholder loading={bookingsLoading}>
                {t('Nu există programări care să corespundă criteriilor selectate.')}
              </KanbanPlaceholder>
            ) : (
              <ShowMoreList
                key={`${bookingsSubFilter}|${bookingSearch}`}
                items={filteredBookings}
                renderItem={(b) => renderBookingCard(b, true)}
              />
            )}
          </div>
        )}
      </div>
    </>
  );
}
