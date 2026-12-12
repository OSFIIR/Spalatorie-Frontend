/**
 * @fileoverview Bara de navigare de jos a panoului, pe telefon și tabletă (sub 1024px).
 */
import { FiCalendar, FiGrid, FiSliders, FiUsers } from 'react-icons/fi';
import MachineIcon from '@/components/machines/MachineIcon/MachineIcon';
import { t } from '@/i18n/i18n';

/**
 * @param {{ admin: object }} props Starea și acțiunile panoului, adunate în `AdminPanel.jsx`.
 * @returns {import('react').JSX.Element}
 */
export default function AdminBottomNav({ admin }) {
  const {
    activeSection,
    selectSection,
  } = admin;

  return (
    <>
      <nav className="adm__bottom-nav" aria-label={t('Navigare mobilă administrare')}>
        <button
          type="button"
          onClick={() => selectSection('dashboard')}
          className={`adm__bottom-nav-item ${
            activeSection === 'dashboard' ? 'adm__bottom-nav-item--active' : ''
          }`}
        >
          <FiGrid size={20} aria-hidden="true" />
          <span>{t('Dashboard')}</span>
        </button>

        <button
          type="button"
          onClick={() => selectSection('machines')}
          className={`adm__bottom-nav-item ${
            activeSection === 'machines' ? 'adm__bottom-nav-item--active' : ''
          }`}
        >
          <MachineIcon type="washer" size={20} />
          <span>{t('Mașini')}</span>
        </button>

        <button
          type="button"
          onClick={() => selectSection('users')}
          className={`adm__bottom-nav-item ${
            activeSection === 'users' ? 'adm__bottom-nav-item--active' : ''
          }`}
        >
          <FiUsers size={20} aria-hidden="true" />
          <span>{t('Utilizatori')}</span>
        </button>

        <button
          type="button"
          onClick={() => selectSection('settings')}
          className={`adm__bottom-nav-item ${
            activeSection === 'settings' ? 'adm__bottom-nav-item--active' : ''
          }`}
        >
          <FiSliders size={20} aria-hidden="true" />
          <span>{t('Setări')}</span>
        </button>

        <button
          type="button"
          onClick={() => selectSection('bookings')}
          className={`adm__bottom-nav-item ${
            activeSection === 'bookings' ? 'adm__bottom-nav-item--active' : ''
          }`}
        >
          <FiCalendar size={20} aria-hidden="true" />
          <span>{t('Programări')}</span>
        </button>
      </nav>
    </>
  );
}
