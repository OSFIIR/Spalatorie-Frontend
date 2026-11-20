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
import RegulationsMenu from '@/shared/components/RegulationsMenu/RegulationsMenu';
import ThemeToggle from '@/shared/components/ThemeToggle/ThemeToggle';
import { useCaminDocuments } from '@/features/camin/hooks/useCaminDocuments';
import { useDismiss } from '@/shared/hooks/useDismiss';
import Logo from '@/shared/components/Logo/Logo';
import ActingBanner from '@/features/superadmin/components/ActingBanner/ActingBanner';
import './Navbar.scss';

const roundLinkClass = ({ isActive }) =>
  `app-navbar__round-btn ${isActive ? 'app-navbar__round-btn--active' : ''}`;

const menuLinkClass = ({ isActive }) =>
  `app-navbar__menu-item ${isActive ? 'app-navbar__menu-item--active' : ''}`;

const Avatar = ({ size }) => <FiUser size={size} aria-hidden="true" />;

/**
 * Pe ecrane mari butoanele stau direct în bară. Sub 900px (telefon, tabletă)
 * sunt strânse într-un meniu care se deschide din butonul din dreapta.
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
        <Link to="/" className="app-navbar__brand" aria-label="Pagina principală" onClick={closeMenu}>
          <Logo className="app-navbar__logo" />
        </Link>

        <Link to="/" className="app-navbar__brand app-navbar__brand-text" onClick={closeMenu}>
          Spălătorie
        </Link>

        {/* Ecrane mari: butoanele direct în bară */}
        <div className="app-navbar__actions">
          <RegulationsMenu />
          {isAdmin && (
            <NavLink
              to="/admin"
              aria-label="Panou administrator"
              title="Panou administrator"
              className={roundLinkClass}
            >
              <FiSliders size={22} aria-hidden="true" />
            </NavLink>
          )}
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
          <NavLink
            to="/profil"
            aria-label="Profilul meu"
            title="Profilul meu"
            className={(state) => `${roundLinkClass(state)} app-navbar__avatar`}
          >
            <Avatar size={22} />
          </NavLink>
        </div>

        {/* Telefon / tabletă: meniu derulant */}
        <div ref={menuRef} className="app-navbar__menu">
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="app-navbar-menu"
            aria-label={menuOpen ? 'Închide meniul' : 'Deschide meniul'}
            onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
            className={`app-navbar__round-btn ${menuOpen ? 'app-navbar__round-btn--active' : ''}`}
          >
            {menuOpen ? <FiX size={22} aria-hidden="true" /> : <FiMenu size={22} aria-hidden="true" />}
          </button>

          {menuOpen && (
            <nav id="app-navbar-menu" aria-label="Meniu" className="app-navbar__menu-panel">
              <NavLink to="/profil" onClick={closeMenu} className={menuLinkClass}>
                <span className="app-navbar__menu-icon app-navbar__avatar">
                  <Avatar size={18} />
                </span>
                <span className="app-navbar__menu-text">
                  Profilul meu
                  {user?.name && <span className="app-navbar__menu-sub">{user.name}</span>}
                </span>
              </NavLink>

              {isAdmin && (
                <NavLink to="/admin" onClick={closeMenu} className={menuLinkClass}>
                  <span className="app-navbar__menu-icon">
                    <FiSliders size={18} aria-hidden="true" />
                  </span>
                  <span className="app-navbar__menu-text">Panou administrator</span>
                </NavLink>
              )}

              <button type="button" onClick={toggleTheme} className="app-navbar__menu-item">
                <span className="app-navbar__menu-icon">
                  {isDark ? <FiSun size={18} aria-hidden="true" /> : <FiMoon size={18} aria-hidden="true" />}
                </span>
                <span className="app-navbar__menu-text">
                  {isDark ? 'Tema luminoasă' : 'Tema întunecată'}
                </span>
              </button>

              <button
                type="button"
                aria-expanded={regulationsOpen}
                onClick={() => setRegulationsOpen((o) => !o)}
                className="app-navbar__menu-item"
              >
                <span className="app-navbar__menu-icon">
                  <FiBookOpen size={18} aria-hidden="true" />
                </span>
                <span className="app-navbar__menu-text">Regulamente</span>
                {regulationsOpen ? (
                  <FiChevronUp size={16} aria-hidden="true" className="app-navbar__menu-chevron" />
                ) : (
                  <FiChevronDown size={16} aria-hidden="true" className="app-navbar__menu-chevron" />
                )}
              </button>

              {regulationsOpen && (
                <div className="app-navbar__menu-sublist">
                  {documents.length === 0 && (
                    <p className="app-navbar__menu-subitem">Căminul nu are încă documente.</p>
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
    </header>
  );
};

export default Navbar;
