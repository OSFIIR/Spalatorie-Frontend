import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '@/features/auth/SessionProvider';
import { userMessage } from '@/core/http/errors';
import { logError } from '@/core/logger';
import { EMAIL_RE } from '@/features/profile/profileModel';
import AuthLayout from '@/shared/components/AuthLayout/AuthLayout';
import FormField from '@/shared/components/FormField/FormField';

/**
 * Pagina de autentificare (/login).
 */
const LoginPage = () => {
  const { login } = useSession();
  const navigate = useNavigate();

  const [values, setValues] = useState({ email: '', password: '' });
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const errors = {
    ...(EMAIL_RE.test(values.email.trim()) ? {} : { email: 'Adresa de email nu este validă.' }),
    ...(values.password ? {} : { password: 'Introdu parola.' }),
  };
  const visibleErrors = showErrors ? errors : {};

  const handleChange = (key) => (e) => {
    setFormError(null);
    setValues((v) => ({ ...v, [key]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await login(values.email.trim().toLowerCase(), values.password);
      navigate('/', { replace: true });
    } catch (err) {
      logError('auth:login', err);
      setFormError(err?.status === 401 ? 'Email sau parolă greșită.' : userMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      subtitle="Intră în cont"
      footer={
        <>
          Nu ai cont? <Link to="/inregistrare">Creează unul</Link>
          <br />
          Administrezi un cămin nou? <Link to="/camin-nou">Înregistrează-l</Link>
        </>
      }
    >
      <form className="auth-page__card" onSubmit={handleSubmit} noValidate>
        <FormField
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange('email')}
          disabled={submitting}
          error={visibleErrors.email}
        />
        <FormField
          label="Parolă"
          type="password"
          autoComplete="current-password"
          value={values.password}
          onChange={handleChange('password')}
          disabled={submitting}
          error={visibleErrors.password}
        />

        {formError && (
          <p role="alert" className="auth-page__error">
            {formError}
          </p>
        )}

        <button type="submit" className="auth-page__submit" disabled={submitting}>
          {submitting ? 'Se încarcă...' : 'Intră în cont'}
        </button>
      </form>
    </AuthLayout>
  );
};

export default LoginPage;
