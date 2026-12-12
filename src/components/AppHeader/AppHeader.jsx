/**
 * @fileoverview Antetul panoului: titlul, tab-urile de administrare, tema și deconectarea.
 * `NavLink` primește `isActive`, ca tab-ul paginii curente să fie evidențiat.
 *
 * Super adminul acordat (`full = false`) vede doar tab-ul „Pop-up-uri”, singura pagină la care are acces.
 */
import { NavLink } from 'react-router-dom';
import { FiActivity, FiBell, FiGrid, FiLogOut, FiMail, FiMoon, FiShield, FiSun, FiTrash2 } from 'react-icons/fi';

/**
 * @param {{ isActive: boolean }} state
 * @returns {string} Clasele CSS ale unui tab.
 */
const tabClass = ({ isActive }) => `sa-tab ${isActive ? 'sa-tab--active' : ''}`;

/**
 * @param {object} props
 * @param {'light' | 'dark'} props.theme
 * @param {() => void} props.onToggleTheme
 * @param {() => void} props.onLogout
 * @param {boolean} props.full `true` pentru super admin, `false` pentru super admin acordat.
 */
export default function AppHeader({ theme, onToggleTheme, onLogout, full }) {
  return (
    <header className="sa-header">
      <div className="sa-header__inner">
        <span className="sa-brand">
          Spălătorie <span className="sa-brand__pill">{full ? 'Super admin' : 'Pop-up-uri'}</span>
        </span>
        <nav className="sa-tabs" aria-label="Secțiuni" data-tutorial="superadmin-navigation">
          {full && (
            <NavLink to="/" end className={tabClass}>
              <FiGrid size={16} aria-hidden="true" /> Cămine
            </NavLink>
          )}
          <NavLink to="/popups" className={tabClass}>
            <FiBell size={16} aria-hidden="true" /> Pop-up-uri
          </NavLink>
          {full && (
            <>
              <NavLink to="/admini" className={tabClass}>
                <FiShield size={16} aria-hidden="true" /> Admini
              </NavLink>
              <NavLink to="/cleanup" className={tabClass}>
                <FiTrash2 size={16} aria-hidden="true" /> Curățare
              </NavLink>
              <NavLink to="/stare" className={tabClass}>
                <FiActivity size={16} aria-hidden="true" /> Stare
              </NavLink>
              <NavLink to="/emailing" className={tabClass}>
                <FiMail size={16} aria-hidden="true" /> Emailing
              </NavLink>
            </>
          )}
        </nav>
        <div className="sa-header__actions">
          <button type="button" className="sa-icon-btn" onClick={onToggleTheme} aria-label="Schimbă tema">
            {theme === 'dark' ? <FiSun size={18} /> : <FiMoon size={18} />}
          </button>
          <button type="button" className="sa-icon-btn" onClick={onLogout} aria-label="Deconectare">
            <FiLogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
