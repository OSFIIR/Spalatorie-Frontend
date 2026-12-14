/**
 * @fileoverview Secțiunea „Utilizatori”: căutare și cele trei coloane (în așteptare, activi, admini), sau
 * gestionarea după email când lista e oprită din `features`.
 */
import { features } from '@rares/config/features';
import { FiSearch } from 'react-icons/fi';
import { KanbanPlaceholder } from '../cards/KanbanCardSkeleton';
import { Val } from '@rares/components/ui/Skeleton/Skeleton';
import ShowMoreList from '@rares/components/ui/ShowMoreList/ShowMoreList';
import { t } from '@rares/i18n/i18n';

/**
 * @param {{ admin: object }} props Starea și acțiunile panoului, adunate în `AdminPanel.jsx`.
 * @returns {import('react').JSX.Element}
 */
export default function UsersSection({ admin }) {
  const {
    adminUsersList,
    busyUserId,
    handleUserByEmail,
    pendingUsersList,
    renderUserCard,
    setUserEmail,
    setUserSearch,
    setUsersMobileCol,
    standardUsersList,
    userEmail,
    userEmailValid,
    userSearch,
    usersMobileCol,
    usersLoading,
  } = admin;

  return (
    <>
      <div className="adm__content" data-tutorial="admin-users-workspace">
        {!features.userList ? (
          <section className="adm__panel-card">
            <h3 className="adm__card-heading">{t('Gestionare rapidă după email')}</h3>
            <p className="adm__card-sub">
              {t('Aprobă, dezactivează sau schimbă rolul unui utilizator din căminul tău după adresa de email.')}
            </p>
            <div className="adm__field">
              <input
                type="email"
                placeholder={t('email@exemplu.ro')}
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                className="adm__input"
                aria-label={t('Emailul utilizatorului')}
              />
            </div>
            <div className="adm__kcard-btns">
              <button
                type="button"
                disabled={!userEmailValid || Boolean(busyUserId)}
                onClick={() => handleUserByEmail('approve')}
                className="adm__kcard-btn adm__kcard-btn--primary"
              >
                {t('Aprobă')}
              </button>
              <button
                type="button"
                disabled={!userEmailValid || Boolean(busyUserId)}
                onClick={() => handleUserByEmail('disable')}
                className="adm__kcard-btn adm__kcard-btn--danger"
              >
                {t('Dezactivează')}
              </button>
              <button
                type="button"
                disabled={!userEmailValid || Boolean(busyUserId)}
                onClick={() => handleUserByEmail('admin')}
                className="adm__kcard-btn adm__kcard-btn--ghost"
              >
                {t('Fă admin')}
              </button>
              <button
                type="button"
                disabled={!userEmailValid || Boolean(busyUserId)}
                onClick={() => handleUserByEmail('user')}
                className="adm__kcard-btn adm__kcard-btn--ghost"
              >
                {t('Fă user')}
              </button>
            </div>
          </section>
        ) : (
          <>
            <div className="adm__toolbar">
              <div className="adm__search-box">
                <FiSearch size={16} className="adm__search-icon" />
                <input
                  type="text"
                  placeholder={t('Caută utilizator după nume, email, cameră sau telefon...')}
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="adm__search-input"
                />
              </div>
            </div>

            {/* Selector mobil pentru Utilizatori */}
            <div className="adm__mobile-section-bar">
              <h2 className="adm__mobile-section-title">{t('Conturi')}</h2>
              <div className="adm__mobile-seg" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={usersMobileCol === 'pending'}
                  onClick={() => setUsersMobileCol('pending')}
                  className={`adm__mobile-seg-btn ${usersMobileCol === 'pending' ? 'adm__mobile-seg-btn--active' : ''}`}
                  data-tutorial="admin-user-activation"
                >
                  Așteptare ({pendingUsersList.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={usersMobileCol === 'active'}
                  onClick={() => setUsersMobileCol('active')}
                  className={`adm__mobile-seg-btn ${usersMobileCol === 'active' ? 'adm__mobile-seg-btn--active' : ''}`}
                  data-tutorial="admin-user-role admin-user-move"
                >
                  Locatari ({standardUsersList.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={usersMobileCol === 'admins'}
                  onClick={() => setUsersMobileCol('admins')}
                  className={`adm__mobile-seg-btn ${usersMobileCol === 'admins' ? 'adm__mobile-seg-btn--active' : ''}`}
                >
                  Admini ({adminUsersList.length})
                </button>
              </div>
            </div>

            <div className="adm__kanban">
              {/* Coloana 1: În așteptare / Dezactivați */}
              <div
                className={`adm__kanban-col ${usersMobileCol !== 'pending' ? 'adm__kanban-col--mobile-hidden' : ''}`}
              >
                <div className="adm__kanban-head">
                  <h3 className="adm__kanban-title" data-tutorial="admin-user-activation">
                    {t('În așteptare')}
                  </h3>
                  <span className="adm__kanban-count">
                    <Val loading={usersLoading} width="1rem">
                      {pendingUsersList.length}
                    </Val>
                  </span>
                </div>

                <div className="adm__kanban-list">
                  {pendingUsersList.length === 0 ? (
                    <KanbanPlaceholder loading={usersLoading} kind="user">
                      {t('Niciun cont dezactivat.')}
                    </KanbanPlaceholder>
                  ) : (
                    <ShowMoreList
                      key={userSearch}
                      items={pendingUsersList}
                      renderItem={(u) => renderUserCard(u, t('Așteaptă activarea'), 'adm__kcard-tag--warn')}
                    />
                  )}
                </div>
              </div>

              {/* Coloana 2: Utilizatori Activi */}
              <div className={`adm__kanban-col ${usersMobileCol !== 'active' ? 'adm__kanban-col--mobile-hidden' : ''}`}>
                <div className="adm__kanban-head">
                  <h3 className="adm__kanban-title" data-tutorial="admin-user-role admin-user-move">
                    {t('Locatari activi')}
                  </h3>
                  <span className="adm__kanban-count">
                    <Val loading={usersLoading} width="1rem">
                      {standardUsersList.length}
                    </Val>
                  </span>
                </div>

                <div className="adm__kanban-list">
                  {standardUsersList.length === 0 ? (
                    <KanbanPlaceholder loading={usersLoading} kind="user">
                      {t('Niciun utilizator activ găsit.')}
                    </KanbanPlaceholder>
                  ) : (
                    <ShowMoreList
                      key={userSearch}
                      items={standardUsersList}
                      renderItem={(u) => renderUserCard(u, t('Locatar aprobat'))}
                    />
                  )}
                </div>
              </div>

              {/* Coloana 3: Administratori */}
              <div className={`adm__kanban-col ${usersMobileCol !== 'admins' ? 'adm__kanban-col--mobile-hidden' : ''}`}>
                <div className="adm__kanban-head">
                  <h3 className="adm__kanban-title">{t('Administratori')}</h3>
                  <span className="adm__kanban-count">
                    <Val loading={usersLoading} width="1rem">
                      {adminUsersList.length}
                    </Val>
                  </span>
                </div>

                <div className="adm__kanban-list">
                  {adminUsersList.length === 0 ? (
                    <KanbanPlaceholder loading={usersLoading} kind="user">
                      {t('Niciun administrator găsit.')}
                    </KanbanPlaceholder>
                  ) : (
                    <ShowMoreList
                      key={userSearch}
                      items={adminUsersList}
                      renderItem={(u) => renderUserCard(u, t('Administrator'))}
                    />
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
