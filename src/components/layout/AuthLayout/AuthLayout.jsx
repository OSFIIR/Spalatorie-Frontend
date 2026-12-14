/**
 * @fileoverview Cadrul comun al paginilor pentru vizitatori: login, înregistrare, cămin nou, parolă uitată.
 *
 * CUM ARATĂ
 * Pe ecrane late pagina e împărțită în două:
 * - stânga, „vitrina”: fundalul albastru (sau închis, pe tema întunecată) al aplicației, logo-ul OSFIIR,
 *   ce face aplicația, comutatorul de temă și linkul spre termeni;
 * - dreapta: titlul paginii și formularul, pe fundal deschis, fără alte distrageri.
 * Pe telefon vitrina se strânge într-o bandă scurtă deasupra formularului (doar logo și o frază).
 *
 * `children` e un prop special în React: tot ce pui între `<AuthLayout>` și `</AuthLayout>`.
 * Așa fiecare pagină își pune propriul formular, iar restul cadrului rămâne identic.
 */
import { Link } from 'react-router-dom';
import { FiCalendar, FiList, FiRadio } from 'react-icons/fi';
import Logo from '@/components/ui/Logo/Logo';
import ThemeToggle from '@/components/layout/ThemeToggle/ThemeToggle';
import LanguageToggle from '@/components/layout/LanguageToggle/LanguageToggle';
import { useThemeContext } from '@/hooks/useThemeContext';
import './AuthLayout.scss';
import { t } from '@/i18n/i18n';

/** Ce face aplicația, pe scurt, afișat în vitrină. */
const FEATURES = [
  { icon: FiCalendar, title: 'Rezervi în câteva secunde', text: 'Alegi mașina și intervalul, din telefon.' },
  { icon: FiRadio, title: 'Vezi live ce e liber', text: 'Orarul se actualizează singur, fără refresh.' },
  { icon: FiList, title: 'Rezervări și istoric', text: 'Îți vezi rezervările și istoricul într-un singur loc.' },
];

/**
 * @param {object} props
 * @param {string} [props.subtitle] Titlul formularului (ex. „Intră în cont”).
 * @param {import('react').ReactNode} props.children Formularul paginii.
 * @param {import('react').ReactNode} [props.footer] Linkul către pagina cealaltă (ex. „Nu ai cont?”).
 * @param {boolean} [props.wide] Formular mai lat, pentru formulare mari (ex. crearea căminului).
 * @returns {import('react').JSX.Element}
 */
const AuthLayout = ({ subtitle, children, footer, wide = false }) => {
  const { theme, toggleTheme } = useThemeContext();

  return (
    <div className={`auth-page ${wide ? 'auth-page--wide' : ''}`}>
      <aside className="auth-page__showcase">
        <div className="auth-page__showcase-top">
          <Logo className="auth-page__logo" />
          <div className="auth-page__toggles">
            <LanguageToggle />
            <ThemeToggle theme={theme} onToggle={toggleTheme} />
          </div>
        </div>

        <div className="auth-page__pitch">
          <p className="auth-page__headline">{t('Spălătoria căminului, fără cozi și fără bilețele pe ușă.')}</p>
          <ul className="auth-page__features">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="auth-page__feature">
                <span className="auth-page__feature-icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <span>
                  <strong>{t(title)}</strong>
                  <span className="auth-page__feature-text">{t(text)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="auth-page__legal">
          © OSFIIR {new Date().getFullYear()} · <Link to="/termeni">{t('Termeni și condiții')}</Link>
        </p>

        <div className="auth-page__watermark" aria-hidden="true">
          {t('OSFIIR')}
        </div>
      </aside>

      <main className="auth-page__main">
        <div className="auth-page__inner">
          {subtitle && <h1 className="auth-page__title">{subtitle}</h1>}

          {children}

          {footer && <p className="auth-page__switch">{footer}</p>}
        </div>
      </main>
    </div>
  );
};

export default AuthLayout;
