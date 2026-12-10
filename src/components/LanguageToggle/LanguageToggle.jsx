/**
 * @fileoverview Butonul rotund care schimbă limba aplicației între română și engleză.
 *
 * Pe buton scrie limba în care treci (pe română arată „EN”, pe engleză arată „RO”), ca
 * userul să vadă direct ce se întâmplă dacă apasă. Limba e ținută în `i18n/i18n.js`;
 * butonul doar o citește (`useLanguage`) și o schimbă (`setLanguage`).
 *
 * Arată la fel ca butonul de temă (`ThemeToggle`), ca să stea frumos unul lângă altul.
 */
import { setLanguage, t, useLanguage } from '@/i18n/i18n';
import '../ThemeToggle/ThemeToggle.scss';
import './LanguageToggle.scss';

/**
 * @param {{ variant?: 'round' | 'menu' }} props `round` = buton rotund (bara de sus),
 *   `menu` = rând în meniul de pe telefon (ca „Tema întunecată”).
 * @returns {import('react').JSX.Element}
 */
const LanguageToggle = ({ variant = 'round' }) => {
  const language = useLanguage();
  const next = language === 'ro' ? 'en' : 'ro';
  // Textul e scris direct în limba în care trecem, ca să-l înțeleagă cine nu știe limba curentă.
  const label = next === 'en' ? 'Switch to English' : 'Schimbă în română';

  if (variant === 'menu') {
    return (
      <button type="button" onClick={() => setLanguage(next)} className="app-navbar__menu-item" lang={next}>
        <span className="app-navbar__menu-icon language-toggle__code">{next.toUpperCase()}</span>
        <span className="app-navbar__menu-text">{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setLanguage(next)}
      aria-label={label}
      title={`${t('Limba')}: ${label}`}
      className="theme-toggle language-toggle"
      lang={next}
    >
      {next.toUpperCase()}
    </button>
  );
};

export default LanguageToggle;
