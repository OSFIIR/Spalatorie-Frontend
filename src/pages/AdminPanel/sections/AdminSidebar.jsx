/**
 * @fileoverview Meniul din stânga al panoului (pe telefon se deschide peste pagină): secțiunile, programul
 * spălătoriei și profilul adminului.
 */
import Logo from '@/components/ui/Logo/Logo';
import { features } from '@/config/features';
import { formatClock } from '@/models/settingsModel';
import MachineIcon from '@/components/machines/MachineIcon/MachineIcon';
import {
  FiArrowLeft,
  FiCalendar,
  FiChevronDown,
  FiChevronUp,
  FiClock,
  FiFileText,
  FiGrid,
  FiHome,
  FiMail,
  FiSettings,
  FiSliders,
  FiUser,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { t } from '@/i18n/i18n';
import { Val } from '@/components/ui/Skeleton/Skeleton';

/**
 * @param {{ admin: object }} props Starea și acțiunile panoului, adunate în `AdminPanel.jsx`.
 * @returns {import('react').JSX.Element}
 */
/** Paginile din grupul „Setări”, în ordinea din meniu, cu iconița fiecăreia. */
const SETTINGS_ITEMS = [
  { tab: 'config', Icon: FiSettings },
  { tab: 'camin', Icon: FiMail },
  { tab: 'rooms', Icon: FiHome },
  { tab: 'documents', Icon: FiFileText },
];

export default function AdminSidebar({ admin }) {
  const {
    activeDraft,
    activeSection,
    allBookings,
    bookingsNavOpen,
    bookingsLoading,
    bookingsSubFilter,
    caminLoading,
    categorizedBookings,
    dirty,
    machines,
    mobileSidebarOpen,
    selectSection,
    setActiveSection,
    setBookingsNavOpen,
    setMobileSidebarOpen,
    setSettingsNavOpen,
    settingsNavOpen,
    settingsTab,
    settingsTabTitles,
    totalSlots,
    user,
    users,
    usersLoading,
  } = admin;

  return (
    <>
      {/* Overlay mobil */}
      {mobileSidebarOpen && (
        <div className="adm__backdrop" onClick={() => setMobileSidebarOpen(false)} aria-hidden="true" />
      )}

      {/* SIDEBAR STÂNGA */}
      <aside className={`adm__sidebar ${mobileSidebarOpen ? 'adm__sidebar--open' : ''}`}>
        <div className="adm__brand">
          <Link to="/" className="adm__brand-link" aria-label={t('Pagina principală')}>
            <Logo className="adm__brand-svg" />
          </Link>
          <button
            type="button"
            className="adm__sidebar-close"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label={t('Închide meniul')}
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Dashboard-ul ține locul fostului titlu „Panou Administrator” și are stilul lui: o casetă
            evidențiată, în capul meniului. Rămâne buton: duce la Dashboard. */}
        <button
          type="button"
          onClick={() => selectSection('dashboard')}
          className={`adm__workspace-box adm__workspace-box--btn ${activeSection === 'dashboard' ? 'adm__workspace-box--active' : ''}`}
          aria-current={activeSection === 'dashboard' ? 'page' : undefined}
        >
          <span className="adm__workspace-label">
            <span>{t('Dashboard')}</span>
            <FiGrid size={14} aria-hidden="true" />
          </span>
        </button>

        {/* Navigare principală */}
        <nav className="adm__nav" aria-label={t('Meniu administrare')} data-tutorial="admin-navigation">
          <button
            type="button"
            onClick={() => selectSection('machines')}
            className={`adm__nav-item ${activeSection === 'machines' ? 'adm__nav-item--active' : ''}`}
          >
            <span className="adm__nav-item-left">
              <MachineIcon type="washer" size={18} />
              <span>{t('Mașini & Mentenanță')}</span>
            </span>
            <span className="adm__nav-badge">
              <Val loading={caminLoading} width="1rem">
                {machines.length}
              </Val>
            </span>
          </button>

          <button
            type="button"
            onClick={() => selectSection('users')}
            className={`adm__nav-item ${activeSection === 'users' ? 'adm__nav-item--active' : ''}`}
          >
            <span className="adm__nav-item-left">
              <FiUsers size={18} aria-hidden="true" />
              <span>{t('Utilizatori')}</span>
            </span>
            {features.userList && (
              <span className="adm__nav-badge">
                <Val loading={usersLoading} width="1rem">
                  {users.length}
                </Val>
              </span>
            )}
          </button>

          {/* Grup pliabil Setări: fiecare parte a setărilor are pagina ei (vezi `SETTINGS_TAB_PATHS`). */}
          <div className="adm__nav-group">
            <button
              type="button"
              onClick={() => {
                if (activeSection !== 'settings') selectSection('settings');
                setSettingsNavOpen((o) => (activeSection === 'settings' ? !o : true));
              }}
              className={`adm__nav-group-head ${activeSection === 'settings' ? 'adm__nav-group-head--active' : ''}`}
              aria-expanded={settingsNavOpen}
            >
              <span className="adm__nav-item-left">
                <FiSliders size={18} aria-hidden="true" />
                <span>{t('Setări')}</span>
              </span>
              <span className="adm__nav-item-left">
                {dirty && <span className="adm__nav-dot" title={t('Modificări nesalvate')} />}
                {settingsNavOpen ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}
              </span>
            </button>

            {settingsNavOpen && (
              <div className="adm__nav-sublist">
                {SETTINGS_ITEMS.map(({ tab, Icon }) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => selectSection('settings', tab)}
                    className={`adm__nav-subitem ${
                      activeSection === 'settings' && settingsTab === tab ? 'adm__nav-subitem--active' : ''
                    }`}
                    aria-current={activeSection === 'settings' && settingsTab === tab ? 'page' : undefined}
                  >
                    <Icon size={14} aria-hidden="true" />
                    <span>{t(settingsTabTitles[tab])}</span>
                    {/* Modificările nesalvate sunt doar în „Configurare”: punctul arată unde trebuie salvat. */}
                    {tab === 'config' && dirty && <span className="adm__nav-dot" title={t('Modificări nesalvate')} />}
                  </button>
                ))}
              </div>
            )}
          </div>
          {/* Grup pliabil Programări */}
          <div className="adm__nav-group">
            <button
              type="button"
              onClick={() => {
                setActiveSection('bookings');
                setBookingsNavOpen((o) => !o);
              }}
              className={`adm__nav-group-head ${activeSection === 'bookings' ? 'adm__nav-group-head--active' : ''}`}
            >
              <span className="adm__nav-item-left">
                <FiCalendar size={18} aria-hidden="true" />
                <span>{t('Programări')}</span>
              </span>
              {bookingsNavOpen ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}
            </button>

            {bookingsNavOpen && (
              <div className="adm__nav-sublist">
                <button
                  type="button"
                  onClick={() => selectSection('bookings', 'all')}
                  className={`adm__nav-subitem ${
                    activeSection === 'bookings' && bookingsSubFilter === 'all' ? 'adm__nav-subitem--active' : ''
                  }`}
                >
                  <span className="adm__shape adm__shape--circle-cyan" />
                  <span>{t('Toate')}</span>
                  <span className="adm__nav-badge">
                    <Val loading={bookingsLoading} width="1rem">
                      {allBookings.length}
                    </Val>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => selectSection('bookings', 'in_progress')}
                  className={`adm__nav-subitem ${
                    activeSection === 'bookings' && bookingsSubFilter === 'in_progress'
                      ? 'adm__nav-subitem--active'
                      : ''
                  }`}
                >
                  <span className="adm__shape adm__shape--circle-mint" />
                  <span>{t('În desfășurare')}</span>
                  <span className="adm__nav-badge">
                    <Val loading={bookingsLoading} width="1rem">
                      {categorizedBookings.inProgress.length}
                    </Val>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => selectSection('bookings', 'upcoming')}
                  className={`adm__nav-subitem ${
                    activeSection === 'bookings' && bookingsSubFilter === 'upcoming' ? 'adm__nav-subitem--active' : ''
                  }`}
                >
                  <span className="adm__shape adm__shape--triangle-purple" />
                  <span>{t('Viitoare')}</span>
                  <span className="adm__nav-badge">
                    <Val loading={bookingsLoading} width="1rem">
                      {categorizedBookings.upcoming.length}
                    </Val>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => selectSection('bookings', 'completed')}
                  className={`adm__nav-subitem ${
                    activeSection === 'bookings' && bookingsSubFilter === 'completed' ? 'adm__nav-subitem--active' : ''
                  }`}
                >
                  <span className="adm__shape adm__shape--star-mint" />
                  <span>{t('Finalizate')}</span>
                  <span className="adm__nav-badge">
                    <Val loading={bookingsLoading} width="1rem">
                      {categorizedBookings.completed.length}
                    </Val>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => selectSection('bookings', 'cancelled')}
                  className={`adm__nav-subitem ${
                    activeSection === 'bookings' && bookingsSubFilter === 'cancelled' ? 'adm__nav-subitem--active' : ''
                  }`}
                >
                  <span className="adm__shape adm__shape--square-red" />
                  <span>{t('Anulate')}</span>
                  <span className="adm__nav-badge">
                    <Val loading={bookingsLoading} width="1rem">
                      {categorizedBookings.cancelled.length}
                    </Val>
                  </span>
                </button>
              </div>
            )}
          </div>
        </nav>

        {/* Card Program Spălătorie în stânga-jos */}
        <div className="adm__schedule-widget">
          <div className="adm__schedule-widget-time">
            <FiClock size={13} aria-hidden="true" />
            {/* Programul vine din setările căminului: până sosesc, blocuri gri în locul orelor. */}
            <span>
              <Val loading={caminLoading} width="5.5rem">
                {formatClock(activeDraft.openMinutes)} - {formatClock(activeDraft.closeMinutes)}
              </Val>
            </span>
          </div>
          <p className="adm__schedule-widget-title">{t('Program Spălătorie')}</p>
          <p className="adm__schedule-widget-sub">
            <Val loading={caminLoading} width="9rem">
              {t('{slots} intervale / zi · avans {days} zile', { slots: totalSlots, days: activeDraft.maxAdvanceDays })}
            </Val>
          </p>
          <div className="adm__schedule-widget-bar">
            <div
              className="adm__schedule-widget-fill"
              style={{
                width: caminLoading ? 0 : `${Math.min(100, Math.round((totalSlots / 48) * 100))}%`,
              }}
            />
          </div>
        </div>

        {/* Profil administrator & buton întoarcere în aplicație */}
        <div className="adm__profile">
          <div className="adm__profile-avatar">
            <FiUser size={18} aria-hidden="true" />
          </div>
          <div className="adm__profile-info">
            <p className="adm__profile-name">{user?.name || 'Administrator'}</p>
            <p className="adm__profile-email">{user?.email || ''}</p>
          </div>
          <Link
            to="/"
            className="adm__profile-exit"
            title={t('Înapoi la pagina mașinilor')}
            aria-label={t('Înapoi la pagina mașinilor')}
          >
            <FiArrowLeft size={18} aria-hidden="true" />
          </Link>
        </div>
      </aside>
    </>
  );
}
