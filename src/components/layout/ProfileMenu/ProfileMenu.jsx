/**
 * @fileoverview Butonul de profil din bara de sus: emailul contului logat și un submeniu cu „Profil” și „Deconectare”.
 *
 * Se vede doar pe ecran mare (de la 900px). Pe tabletă, aceleași opțiuni sunt în meniul „hamburger” din
 * `Navbar.jsx`, iar pe telefon în meniul de jos (`MobileDrawer`).
 *
 * CUM FUNCȚIONEAZĂ SUBMENIUL?
 * `open` ține minte dacă e deschis: un click pe buton îl schimbă, iar React arată sau ascunde lista.
 * `useDismiss` îl închide la click în afara lui sau la tasta Escape. `close` e pusă în `useCallback` fiindcă
 * `useDismiss` o are în dependențe: o funcție nouă la fiecare randare ar reporni efectul degeaba.
 */
import { useCallback, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { FiChevronDown, FiChevronUp, FiLogOut, FiUser } from 'react-icons/fi';
import { useSession } from '@/context/SessionProvider';
import { useDismiss } from '@/hooks/useDismiss';
import './ProfileMenu.scss';
import { t } from '@/i18n/i18n';

/**
 * @param {{ user: { email?: string } | null }} props Contul logat.
 * @returns {import('react').JSX.Element}
 */
const ProfileMenu = ({ user }) => {
  const { logout } = useSession();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(menuRef, open, close);

  /** Suntem pe o pagină de profil (`/profil`, `/profil/parola`...): butonul apare evidențiat. */
  const onProfile = pathname.startsWith('/profil');

  return (
    <div ref={menuRef} className="profile-menu">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="profile-menu-list"
        aria-label={`${t('Profilul meu')}${user?.email ? `: ${user.email}` : ''}`}
        // Un email lung e tăiat cu „…” în buton; întreg se vede când ții mouse-ul pe el.
        title={user?.email}
        onClick={() => setOpen((o) => !o)}
        className={`profile-menu__trigger ${onProfile ? 'profile-menu__trigger--active' : ''}`}
      >
        <FiUser size={20} aria-hidden="true" className="profile-menu__icon" />
        {user?.email && <span className="profile-menu__email">{user.email}</span>}
        {open ? (
          <FiChevronUp size={16} aria-hidden="true" className="profile-menu__icon" />
        ) : (
          <FiChevronDown size={16} aria-hidden="true" className="profile-menu__icon" />
        )}
      </button>

      {open && (
        <div id="profile-menu-list" className="profile-menu__dropdown">
          <NavLink to="/profil" onClick={close} className="profile-menu__item">
            <FiUser size={16} aria-hidden="true" className="profile-menu__item-icon" />
            {t('Profil')}
          </NavLink>
          <button type="button" onClick={logout} className="profile-menu__item">
            <FiLogOut size={16} aria-hidden="true" className="profile-menu__item-icon" />
            {t('Deconectare')}
          </button>
        </div>
      )}
    </div>
  );
};

export default ProfileMenu;
