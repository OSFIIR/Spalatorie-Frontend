import Logo from '@/shared/components/Logo/Logo';
import './AuthLayout.scss';

/**
 * Cadrul comun pentru autentificare și creare cont: logo, titlu, formularul (children)
 * și, sub el, linkul către cealaltă pagină (`footer`).
 */
const AuthLayout = ({ subtitle, children, footer }) => (
  <div className="auth-page">
    <div className="auth-page__inner">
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
