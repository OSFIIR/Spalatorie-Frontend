/**
 * @fileoverview Butonul soare/lună care comută tema. Nu ține el tema: o primește prin props
 * (`theme`) și anunță părintele când e apăsat (`onToggle`). Starea stă în `useTheme`.
 *
 * Acesta e un tipar important în React: „componente controlate”. Componenta doar afișează ce primește
 * și raportează acțiunile; decizia o ia părintele. Așa aceeași stare poate fi folosită în mai multe locuri.
 */
import { FiSun, FiMoon } from 'react-icons/fi';
import './ThemeToggle.scss';

/**
 * @param {{ theme: 'light' | 'dark', onToggle: () => void }} props
 */
const ThemeToggle = ({ theme, onToggle }) => {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Activează tema luminoasă' : 'Activează tema întunecată'}
      title={isDark ? 'Tema luminoasă' : 'Tema întunecată'}
      className="theme-toggle"
    >
      {isDark ? <FiSun size={22} aria-hidden="true" /> : <FiMoon size={22} aria-hidden="true" />}
    </button>
  );
};

export default ThemeToggle;
