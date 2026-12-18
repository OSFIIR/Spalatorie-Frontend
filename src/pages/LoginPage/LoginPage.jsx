import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSession } from '@/context/SessionProvider';
import { safeRedirect } from '@/routes/paths';
import { AppShell } from '@/routes/appShellPage';
import { userMessage } from '@/api/errors';
import { toast_error, toast_warn } from '@/utils/Toasts';
import { EMAIL_RE } from '@/models/profileModel';
import AuthLayout from '@/components/layout/AuthLayout/AuthLayout';
import FormField from '@/components/forms/FormField/FormField';
import { t } from '@/i18n/i18n';

const LoginPage = () => {
  const { login, notice, clearNotice } = useSession();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (notice) {
      toast_warn(notice);
      clearNotice();
    }
  }, [notice, clearNotice]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!EMAIL_RE.test(email.trim())) {
      toast_error(t('Adresa de email nu este validă.'));
      return;
    }
    if (!password) {
      toast_error(t('Introdu parola.'));
      return;
    }

    setLoading(true);
    // Descărcăm aplicația în paralel cu verificarea parolei (vezi `routes/appShellPage.js`).
    AppShell.preload();
    try {
      await login(email, password);
      // Înapoi pe pagina pe care voia s-o deschidă înainte de login (vezi `routes/guards.jsx`).
      navigate(safeRedirect(location.state?.from), { replace: true });
    } catch (err) {
      toast_error(userMessage(err));
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      subtitle={t('Intră în cont')}
      footer={
        <>
          {t('Nu ai cont?')} <Link to="/inregistrare">{t('Creează unul')}</Link>
          <br />
          {t('Administrezi un cămin nou?')} <Link to="/camin-nou">{t('Înregistrează-l')}</Link>
        </>
      }
    >
      <form className="auth-page__card" onSubmit={handleSubmit} noValidate>
        <FormField
          label={t('Email')}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={loading}
        />
        <FormField
          label={t('Parolă')}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={loading}
        />

        <Link to="/password/forgot" className="auth-page__forgot">
          {t('Ai uitat parola?')}
        </Link>

        <button type="submit" className="auth-page__submit" disabled={loading}>
          {loading ? t('Se încarcă...') : t('Intră în cont')}
        </button>
      </form>
    </AuthLayout>
  );
};

export default LoginPage;
