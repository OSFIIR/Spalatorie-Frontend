/**
 * @fileoverview Bara de sus: logo, „Regulamente”, panoul de admin, tema, profilul.
 *
 * TREI VARIANTE, ACELAȘI CONȚINUT
 * - Ecran mare (de la 900px): butoanele stau direct în bară.
 * - Tabletă (768–899px): un buton „hamburger” deschide un meniu cu aceleași opțiuni.
 * - Telefon (sub 768px): în bară rămân doar logo-ul, „Spălătorie” și tema. Restul e în meniul de jos
 *   (`MobileDrawer`), deschis din bara „Meniu” de la baza ecranului.
 * Toate variantele sunt mereu în HTML; CSS-ul (media queries din `Navbar.scss`) decide care se vede.
 *
 * `NavLink` (react-router) e un link care știe dacă pagina lui e cea curentă și primește `isActive`,
 * ca butonul să fie evidențiat. `Link` e la fel, dar fără stare activă. Ambele schimbă pagina fără
 * reîncărcare, spre deosebire de un `<a href>` obișnuit.
 */
import { useState, useRef, useCallback } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  FiSliders,
  FiUser,
  FiMenu,
  FiX,
  FiSun,
  FiMoon,
  FiBookOpen,
  FiChevronDown,
  FiChevronUp,
  FiDownload,
} from 'react-icons/fi';
import RegulationsMenu from '@rares/components/layout/RegulationsMenu/RegulationsMenu';
import ThemeToggle from '@rares/components/layout/ThemeToggle/ThemeToggle';
import LanguageToggle from '@rares/components/layout/LanguageToggle/LanguageToggle';
import { useCaminDocuments } from '@rares/hooks/useCaminDocuments';
import { useDismiss } from '@rares/hooks/useDismiss';
import Logo from '@rares/components/ui/Logo/Logo';
import ActingBanner from '@rares/components/banners/ActingBanner/ActingBanner';
import MobileDrawer from '@rares/components/layout/MobileDrawer/MobileDrawer';
import './Navbar.scss';
import { t } from '@rares/i18n/i18n';

/**
 * Clasele CSS pentru butoanele rotunde din bară; `isActive` vine de la `NavLink`.
 *
 * @param {{ isActive: boolean }} state
 * @returns {string}
 */
const roundLinkClass = ({ isActive }) => `app-navbar__round-btn ${isActive ? 'app-navbar__round-btn--active' : ''}`;

/**
 * Clasele CSS pentru rândurile meniului de pe telefon.
 *
 * @param {{ isActive: boolean }} state
 * @returns {string}
 */
const menuLinkClass = ({ isActive }) => `app-navbar__menu-item ${isActive ? 'app-navbar__menu-item--active' : ''}`;

/**
 * Iconița de profil.
 *
 * @param {{ size: number }} props
 */
const Avatar = ({ size }) => <FiUser size={size} aria-hidden="true" />;

/**
 * @param {object} props
 * @param {'light' | 'dark'} props.theme
 * @param {() => void} props.toggleTheme
 * @param {boolean} props.isAdmin Afișează butonul spre panoul de admin.
 * @param {{ name?: string, email?: string } | null} props.user Datele contului logat.
 */
const Navbar = ({ theme, toggleTheme, isAdmin, user }) => {
  const documents = useCaminDocuments();
  const [menuOpen, setMenuOpen] = useState(false);
  const [regulationsOpen, setRegulationsOpen] = useState(false);
  const menuRef = useRef(null);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    setRegulationsOpen(false);
  }, []);
  useDismiss(menuRef, menuOpen, closeMenu);

  const isDark = theme === 'dark';

  return (
    <header className="app-navbar">
      <div className="app-navbar__inner">
        <Link to="/" className="app-navbar__brand" aria-label={t('Pagina principală')} onClick={closeMenu}>
          <Logo className="app-navbar__logo" />
        </Link>

        <Link to="/" className="app-navbar__brand app-navbar__brand-text" onClick={closeMenu}>
          {t('Spălătorie')}
        </Link>

        <div className="app-navbar__actions">
          <RegulationsMenu />
          {isAdmin && (
            <NavLink
              to="/admin"
              aria-label={t('Panou administrator')}
              title={t('Panou administrator')}
              className={roundLinkClass}
            >
              <FiSliders size={22} aria-hidden="true" />
            </NavLink>
          )}
          <LanguageToggle />
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
          <NavLink
            to="/profil"
            aria-label={t('Profilul meu')}
            title={t('Profilul meu')}
            className={(state) => `${roundLinkClass(state)} app-navbar__avatar`}
          >
            <Avatar size={22} />
          </NavLink>
        </div>

        {/* Telefon: în bară rămâne doar butonul de temă; restul e în meniul de jos (`MobileDrawer`). */}
        <div className="app-navbar__phone-theme">
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>

        <div ref={menuRef} className="app-navbar__menu">
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="app-navbar-menu"
            aria-label={menuOpen ? t('Închide meniul') : 'Deschide meniul'}
            onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
            className={`app-navbar__round-btn ${menuOpen ? 'app-navbar__round-btn--active' : ''}`}
          >
            {menuOpen ? <FiX size={22} aria-hidden="true" /> : <FiMenu size={22} aria-hidden="true" />}
          </button>

          {menuOpen && (
            <nav id="app-navbar-menu" aria-label={t('Meniu')} className="app-navbar__menu-panel">
              <NavLink to="/profil" onClick={closeMenu} className={menuLinkClass}>
                <span className="app-navbar__menu-icon app-navbar__avatar">
                  <Avatar size={18} />
                </span>
                <span className="app-navbar__menu-text">
                  {t('Profilul meu')}
                  {user?.name && <span className="app-navbar__menu-sub">{user.name}</span>}
                </span>
              </NavLink>

              {isAdmin && (
                <NavLink to="/admin" onClick={closeMenu} className={menuLinkClass}>
                  <span className="app-navbar__menu-icon">
                    <FiSliders size={18} aria-hidden="true" />
                  </span>
                  <span className="app-navbar__menu-text">{t('Panou administrator')}</span>
                </NavLink>
              )}

              <button type="button" onClick={toggleTheme} className="app-navbar__menu-item">
                <span className="app-navbar__menu-icon">
                  {isDark ? <FiSun size={18} aria-hidden="true" /> : <FiMoon size={18} aria-hidden="true" />}
                </span>
                <span className="app-navbar__menu-text">{isDark ? t('Tema luminoasă') : t('Tema întunecată')}</span>
              </button>

              <LanguageToggle variant="menu" />

              <button
                type="button"
                aria-expanded={regulationsOpen}
                onClick={() => setRegulationsOpen((o) => !o)}
                className="app-navbar__menu-item"
              >
                <span className="app-navbar__menu-icon">
                  <FiBookOpen size={18} aria-hidden="true" />
                </span>
                <span className="app-navbar__menu-text">{t('Regulamente')}</span>
                {regulationsOpen ? (
                  <FiChevronUp size={16} aria-hidden="true" className="app-navbar__menu-chevron" />
                ) : (
                  <FiChevronDown size={16} aria-hidden="true" className="app-navbar__menu-chevron" />
                )}
              </button>

              {regulationsOpen && (
                <div className="app-navbar__menu-sublist">
                  {documents.length === 0 && (
                    <p className="app-navbar__menu-subitem">{t('Căminul nu are încă documente.')}</p>
                  )}
                  {documents.map((item) => (
                    <a
                      key={item.id}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={closeMenu}
                      className="app-navbar__menu-subitem"
                    >
                      <FiDownload size={14} aria-hidden="true" className="app-navbar__menu-subicon" />
                      {item.title}
                    </a>
                  ))}
                </div>
              )}
            </nav>
          )}
        </div>
      </div>
      <ActingBanner />
      <MobileDrawer isAdmin={isAdmin} user={user} />
    </header>
  );
};

export default Navbar;
