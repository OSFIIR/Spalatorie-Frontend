/**
 * @fileoverview Pagina de creare cont (`/inregistrare`).
 *
 * FLUX
 * 1. La deschidere cerem lista căminelor existente (`caminApi.names()`), pentru câmpul „Cămin”.
 * 2. Userul completează datele. Regulile sunt în `models/profileModel.js`.
 * 3. La trimitere, `register` creează contul și face login automat.
 * 4. Contul nou e NEAPROBAT: userul intră în aplicație, vede orarul și un banner, dar nu poate rezerva
 *    până nu-l aprobă un admin al căminului.
 *
 * `let active = true` în `useEffect`: dacă userul părăsește pagina înainte să vină lista de cămine,
 * cleanup-ul pune `active = false` și nu mai setăm state pe o componentă care nu mai există.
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
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '@/context/SessionProvider';
import { caminApi } from '@/api/caminApi';
import { userMessage } from '@/api/errors';
import { logError } from '@/utils/logger';
import {
  PROFILE_FIELDS,
  EMPTY_PROFILE,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  cleanProfile,
  validateProfile,
  validatePassword,
} from '@/models/profileModel';
import { CAMINE, DEFAULT_CAMIN } from '@/config/env';
import AuthLayout from '@/components/AuthLayout/AuthLayout';
import FormField from '@/components/FormField/FormField';

/**
 * @returns {import('react').JSX.Element}
 */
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

  /**
   * Handler `onChange` pentru un câmp. La checkbox citim `checked` (bifat/nebifat), nu `value`.
   *
   * @param {string} key
   */
  const handleChange = (key) => (e) => {
    setFormError(null);
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues((v) => ({ ...v, [key]: value }));
  };

  /**
   * Validează și creează contul.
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
          hint={`Între ${PASSWORD_MIN_LENGTH} și ${PASSWORD_MAX_LENGTH} de caractere.`}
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
