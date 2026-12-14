/**
 * @fileoverview Bara de sus a panoului (titlul secțiunii, tema, „Înapoi la aplicație”) și eroarea setărilor.
 */
import Logo from '@rares/components/ui/Logo/Logo';
import { FiAlertCircle, FiArrowLeft, FiMoon, FiSun } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { t } from '@rares/i18n/i18n';
import LanguageToggle from '@rares/components/layout/LanguageToggle/LanguageToggle';

/**
 * @param {{ admin: object }} props Starea și acțiunile panoului, adunate în `AdminPanel.jsx`.
 * @returns {import('react').JSX.Element}
 */
export default function AdminTopbar({ admin }) {
  const { activeSection, error, sectionTitles, settingsTab, settingsTabTitles, theme, toggleTheme } = admin;

  return (
    <>
      {/* Topbar */}
      <header className="adm__topbar">
        <div className="adm__topbar-left">
          <Link to="/" className="adm__mobile-brand" aria-label={t('Pagina principală')}>
            <Logo className="adm__mobile-logo" />
          </Link>
          {/* În „Setări” titlul e pagina deschisă (ex. „Camere”), ca adminul să știe unde e. */}
          <h1
            className="adm__page-title"
            data-tutorial={activeSection === 'settings' ? 'admin-settings-tabs' : undefined}
          >
            {t(activeSection === 'settings' ? settingsTabTitles[settingsTab] : sectionTitles[activeSection])}
          </h1>
        </div>

        <div className="adm__topbar-actions">
          <LanguageToggle />
          {toggleTheme && (
            <div className="adm__theme-pill" role="group" aria-label={t('Comută tema')}>
              <button
                type="button"
                onClick={() => theme === 'dark' && toggleTheme()}
                className={`adm__theme-pill-btn ${theme !== 'dark' ? 'adm__theme-pill-btn--active' : ''}`}
                aria-label={t('Tema luminoasă')}
                title={t('Tema luminoasă')}
              >
                <FiSun size={16} />
              </button>
              <button
                type="button"
                onClick={() => theme !== 'dark' && toggleTheme()}
                className={`adm__theme-pill-btn ${theme === 'dark' ? 'adm__theme-pill-btn--active' : ''}`}
                aria-label={t('Tema întunecată')}
                title={t('Tema întunecată')}
              >
                <FiMoon size={16} />
              </button>
            </div>
          )}
          <Link to="/" className="adm__back-link">
            <FiArrowLeft size={16} aria-hidden="true" />
            <span>{t('Înapoi la aplicație')}</span>
          </Link>
        </div>
      </header>

      {/* Eroarea setărilor (de ex. limita depășește numărul de intervale). Mesajele de succes și erorile
          acțiunilor apar ca toast-uri, în colțul ecranului, ca în restul aplicației. */}
      {error && (
        <div className="adm__alerts">
          <div className="adm__alert adm__alert--error" role="alert">
            <FiAlertCircle size={16} />
            <span>{error}</span>
          </div>
        </div>
      )}
    </>
  );
}
