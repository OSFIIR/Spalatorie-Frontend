/**
 * @fileoverview Pagina de login (`/login`).
 *
 * FLUX
 * 1. Userul scrie emailul și parola.
 * 2. La „Intră în cont” chemăm `login` din sesiune. Serverul verifică parola și setează cookie-ul.
 * 3. La succes, `navigate('/', { replace: true })` duce userul pe pagina principală. `replace` înlocuiește
 *    `/login` în istoric, ca butonul „Înapoi” să nu-l întoarcă la formular.
 * 4. La eroare afișăm mesajul (parolă greșită, server indisponibil).
 *
 * TIPARUL FORMULARELOR DIN APLICAȚIE (îl vei regăsi în toate formularele)
 * - `values` (state) ține ce a scris userul. Fiecare input are `value={values.x}` și
 *   `onChange={handleChange('x')}`: React e „sursa adevărului”, input-ul doar afișează („input controlat”).
 * - `errors` NU e state: se calculează din `values` la fiecare randare, deci e mereu la zi.
 * - `showErrors` devine `true` abia după primul „Trimite”, ca să nu certăm userul cât încă scrie.
 * - `submitting` blochează butonul cât timp așteptăm serverul (fără trimiteri duble).
 * - `e.preventDefault()` oprește comportamentul implicit al browserului (reîncărcarea paginii la submit).
 * - `noValidate` pe `<form>` dezactivează mesajele native ale browserului; le afișăm pe ale noastre.
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '@/context/SessionProvider';
import { userMessage } from '@/api/errors';
import { logError } from '@/utils/logger';
import { EMAIL_RE } from '@/models/profileModel';
import AuthLayout from '@/components/AuthLayout/AuthLayout';
import FormField from '@/components/FormField/FormField';

/**
 * @returns {import('react').JSX.Element}
 */
const LoginPage = () => {
  const { login, notice, clearNotice } = useSession();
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

  /**
   * Creează handler-ul `onChange` pentru un câmp. E o „funcție care întoarce funcție”, ca să putem scrie
   * `onChange={handleChange('email')}` în loc de câte o funcție separată pentru fiecare câmp.
   *
   * @param {'email' | 'password'} key
   */
  const handleChange = (key) => (e) => {
    setFormError(null);
    clearNotice();
    setValues((v) => ({ ...v, [key]: e.target.value }));
  };

  /**
   * Trimite formularul: validează, cheamă serverul, navighează sau afișează eroarea.
   *
   * @param {import('react').FormEvent} e
   */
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
        <Link to="/password/forgot" className="auth-page__forgot">
          Ai uitat parola?
        </Link>

        {notice && !formError && (
          <p role="status" className="auth-page__error">
            {notice}
          </p>
        )}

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
