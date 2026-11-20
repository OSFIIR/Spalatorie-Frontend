import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '@/features/auth/SessionProvider';
import { caminApi } from '@/features/camin/caminApi';
import { userMessage } from '@/core/http/errors';
import { logError } from '@/core/logger';
import {
  PROFILE_FIELDS,
  EMPTY_PROFILE,
  PASSWORD_MIN_LENGTH,
  cleanProfile,
  validateProfile,
  validatePassword,
} from '@/features/profile/profileModel';
import { CAMINE, DEFAULT_CAMIN } from '@/core/config';
import AuthLayout from '@/shared/components/AuthLayout/AuthLayout';
import FormField from '@/shared/components/FormField/FormField';


const RegisterPage = () => {
  const { register } = useSession();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    ...EMPTY_PROFILE,
    camin: DEFAULT_CAMIN,
    password: '',
    passwordConfirm: '',
    accepted: false,
  });
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [camine, setCamine] = useState(null);
  const [camineError, setCamineError] = useState(null);

  useEffect(() => {
    let active = true;
    caminApi
      .names()
      .then((names) => {
        if (!active) return;
        const order = (name) => {
          const i = CAMINE.indexOf(name);
          return i === -1 ? CAMINE.length : i;
        };
        const sorted = [...new Set(names)].sort((a, b) => order(a) - order(b) || a.localeCompare(b, 'ro', { numeric: true }));
        setCamine(sorted);
        setValues((v) => (sorted.includes(v.camin) ? v : { ...v, camin: sorted.length === 1 ? sorted[0] : '' }));
      })
      .catch((err) => {
        if (!active) return;
        logError('auth:camine', err);
        setCamine([]);
        setCamineError(userMessage(err));
      });
    return () => {
      active = false;
    };
  }, []);

  const camineLoading = camine === null;
  const camineList = camine ?? [];

  const errors = {
    ...validateProfile(values),
    ...validatePassword(values.password, values.passwordConfirm),
    ...(camineList.includes(values.camin) ? {} : { camin: 'Alege căminul.' }),
    ...(values.accepted ? {} : { accepted: 'Trebuie să accepți regulamentul.' }),
  };
  const visibleErrors = showErrors ? errors : {};

  const handleChange = (key) => (e) => {
    setFormError(null);
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues((v) => ({ ...v, [key]: value }));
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
      await register({
        ...cleanProfile(values),
        camin: values.camin,
        accepted: values.accepted,
        password: values.password,
      });
      navigate('/', { replace: true });
    } catch (err) {
      logError('auth:register', err);
      setFormError(userMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      subtitle="Creează un cont"
      footer={<>Ai deja cont? <Link to="/login">Intră în cont</Link></>}
    >
      <form className="auth-page__card" onSubmit={handleSubmit} noValidate>
        {PROFILE_FIELDS.map((field) => (
          <FormField
            key={field.key}
            label={field.label}
            type={field.type}
            autoComplete={field.autoComplete}
            inputMode={field.inputMode}
            value={values[field.key]}
            onChange={handleChange(field.key)}
            disabled={submitting}
            error={visibleErrors[field.key]}
          />
        ))}

        <div className="form-field">
          <label htmlFor="register-camin" className="form-field__label">Cămin</label>
          <select
            id="register-camin"
            className={`form-field__input ${visibleErrors.camin ? 'form-field__input--invalid' : ''}`}
            value={values.camin}
            onChange={handleChange('camin')}
            disabled={submitting || camineLoading || camineList.length === 0}
          >
            <option value="">
              {camineLoading ? 'Se încarcă căminele...' : 'Alege căminul'}
            </option>
            {camineList.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          {camineError && <p className="form-field__error">{camineError}</p>}
          {!camineLoading && !camineError && camineList.length === 0 && (
            <p className="form-field__hint">Niciun cămin nu este încă înregistrat în aplicație.</p>
          )}
          {visibleErrors.camin && camineList.length > 0 && (
            <p className="form-field__error">{visibleErrors.camin}</p>
          )}
        </div>

        <FormField
          label="Parolă"
          type="password"
          autoComplete="new-password"
          value={values.password}
          onChange={handleChange('password')}
          disabled={submitting}
          error={visibleErrors.password}
          hint={`Cel puțin ${PASSWORD_MIN_LENGTH} caractere.`}
        />
        <FormField
          label="Confirmă parola"
          type="password"
          autoComplete="new-password"
          value={values.passwordConfirm}
          onChange={handleChange('passwordConfirm')}
          disabled={submitting}
          error={visibleErrors.passwordConfirm}
        />

        <label className="auth-page__check">
          <input
            type="checkbox"
            checked={values.accepted}
            onChange={handleChange('accepted')}
            disabled={submitting}
          />
          <span>
            Am citit și accept regulamentul spălătoriei.
          </span>
        </label>
        {visibleErrors.accepted && <p className="form-field__error">{visibleErrors.accepted}</p>}

        {formError && (
          <p role="alert" className="auth-page__error">
            {formError}
          </p>
        )}

        <button type="submit" className="auth-page__submit" disabled={submitting}>
          {submitting ? 'Se încarcă...' : 'Creează contul'}
        </button>
      </form>
    </AuthLayout>
  );
};

export default RegisterPage;
