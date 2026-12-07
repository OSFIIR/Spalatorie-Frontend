/**
 * @fileoverview Cadrul comun al paginilor de login, înregistrare și creare cămin.
 *
 * `children` e un prop special în React: tot ce pui între `<AuthLayout>` și `</AuthLayout>`.
 * Așa fiecare pagină își pune propriul formular, iar logo-ul și titlul rămân identice.
 */
import Logo from '@/components/Logo/Logo';
import { SCENES } from '@/layouts/AppShell/scenes';
import './AuthLayout.scss';

/**
 * @param {object} props
 * @param {string} [props.subtitle] Textul de sub titlu (ex. „Intră în cont”).
 * @param {import('react').ReactNode} props.children Formularul paginii.
 * @param {import('react').ReactNode} [props.footer] Linkul către pagina cealaltă (ex. „Nu ai cont?”).
 * @param {boolean} [props.wide] Coloană mai lată, pentru formulare mari (ex. crearea căminului).
 */
const AuthLayout = ({ subtitle, children, footer, wide = false }) => (
  <div className="auth-page">
    {SCENES.auth.map((transform, index) => (
      <div key={index} aria-hidden="true" className={`bg-blob bg-blob-${index + 1}`} style={{ transform }} />
    ))}

    <div className={`auth-page__inner ${wide ? 'auth-page__inner--wide' : ''}`}>
      <div className="auth-page__brand">
        <Logo className="auth-page__logo" />
        <h1 className="auth-page__title">Spălătorie</h1>
        {subtitle && <p className="auth-page__subtitle">{subtitle}</p>}
      </div>

      {children}

      {footer && <p className="auth-page__switch">{footer}</p>}
    </div>
  </div>
);

export default AuthLayout;
