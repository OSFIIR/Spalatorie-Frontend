/**
 * @fileoverview Bara de sus: logo, „Regulamente”, panoul de admin, tema, profilul.
 *
 * TREI VARIANTE, ACELAȘI CONȚINUT
 * - Ecran mare (de la 900px): butoanele stau direct în bară.
 * - Tabletă (768–899px): un buton „hamburger” deschide un meniu cu aceleași opțiuni.
 * - Telefon (sub 768px): în bară rămân doar logo-ul, „Spălătorie” și tema. Restul e în meniul de jos
 *   (`MobileDrawer`), deschis din bara „Meniu” de la baza ecranului.
 * Pe tabletă și laptop, pastila „Rezervări” duce la prima pagină; chiar pe prima pagină nu apare.
 * Toate variantele sunt mereu în HTML; CSS-ul (media queries din `Navbar.scss`) decide care se vede.
 *
 * `NavLink` (react-router) e un link care știe dacă pagina lui e cea curentă și primește `isActive`,
 * ca butonul să fie evidențiat. `Link` e la fel, dar fără stare activă. Ambele schimbă pagina fără
 * reîncărcare, spre deosebire de un `<a href>` obișnuit.
 */
import { useState, useRef, useCallback } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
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
  FiLogOut,
} from 'react-icons/fi';
import RegulationsMenu from '@/components/layout/RegulationsMenu/RegulationsMenu';
import ProfileMenu from '@/components/layout/ProfileMenu/ProfileMenu';
import ThemeToggle from '@/components/layout/ThemeToggle/ThemeToggle';
import LanguageToggle from '@/components/layout/LanguageToggle/LanguageToggle';
import { useCaminDocuments } from '@/hooks/useCaminDocuments';
import { useSession } from '@/context/SessionProvider';
import { useDismiss } from '@/hooks/useDismiss';
import Logo from '@/components/ui/Logo/Logo';
import ActingBanner from '@/components/banners/ActingBanner/ActingBanner';
import MobileDrawer from '@/components/layout/MobileDrawer/MobileDrawer';
import './Navbar.scss';
import { t } from '@/i18n/i18n';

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
 * @param {object} props
 * @param {'light' | 'dark'} props.theme
 * @param {() => void} props.toggleTheme
 * @param {boolean} props.isAdmin Afișează butonul spre panoul de admin.
 * @param {{ name?: string, email?: string } | null} props.user Datele contului logat (emailul apare la profil).
 */
const Navbar = ({ theme, toggleTheme, isAdmin, user }) => {
  const documents = useCaminDocuments();
  const { logout } = useSession();
  /** Pe prima pagină, „Rezervări” ar duce exact unde ești deja, deci nu apare. */
  const onHome = useLocation().pathname === '/';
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

        {/* Doar pe telefon: numele aplicației, la mijloc. */}
        <Link to="/" className="app-navbar__brand app-navbar__brand-text" onClick={closeMenu}>
          {t('Spălătorie')}
        </Link>

        {/* Tabletă și laptop: înapoi la mașini. Pe telefon face asta bara de jos. */}
        {!onHome && (
          <Link to="/" className="app-navbar__pill" onClick={closeMenu}>
            {t('Rezervări')}
          </Link>
        )}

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
          <ProfileMenu user={user} />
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
            aria-label={menuOpen ? t('Închide meniul') : t('Deschide meniul')}
            onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
            className={`app-navbar__round-btn ${menuOpen ? 'app-navbar__round-btn--active' : ''}`}
          >
            {menuOpen ? <FiX size={22} aria-hidden="true" /> : <FiMenu size={22} aria-hidden="true" />}
          </button>

          {menuOpen && (
            <nav id="app-navbar-menu" aria-label={t('Meniu')} className="app-navbar__menu-panel">
              <NavLink to="/profil" onClick={closeMenu} className={menuLinkClass}>
                <span className="app-navbar__menu-icon app-navbar__avatar">
                  <FiUser size={18} aria-hidden="true" />
                </span>
                <span className="app-navbar__menu-text">
                  {t('Profilul meu')}
                  {user?.email && <span className="app-navbar__menu-sub">{user.email}</span>}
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

              <button type="button" onClick={logout} className="app-navbar__menu-item">
                <span className="app-navbar__menu-icon">
                  <FiLogOut size={18} aria-hidden="true" />
                </span>
                <span className="app-navbar__menu-text">{t('Deconectare')}</span>
              </button>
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
