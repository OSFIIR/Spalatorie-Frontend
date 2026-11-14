import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { userMessage } from '../../api/errors';
import { logError } from '../../utils/logger';
import {
  PROFILE_FIELDS,
  EMPTY_PROFILE,
  PASSWORD_MIN_LENGTH,
  cleanProfile,
  validateProfile,
  validatePassword,
} from '../../utils/profileModel';
import AuthLayout from '../../components/AuthLayout/AuthLayout';
import FormField from '../../components/FormField/FormField';

/**
 * Pagina de creare cont (/inregistrare): aceleași date ca în profil, plus parola.
 */
const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState({ ...EMPTY_PROFILE, password: '', passwordConfirm: '' });
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const errors = {
    ...validateProfile(values),
    ...validatePassword(values.password, values.passwordConfirm),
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
      // CE SE TRIMITE CĂTRE BACKEND:
      // - { lastName, firstName, email, phone, room, password }
      // CE SE CERE DE LA BACKEND:
      // - Crearea contului, deschiderea sesiunii și profilul utilizatorului nou
      await register({ ...cleanProfile(values), password: values.password });
      navigate('/', { replace: true });
    } catch (err) {
      logError('auth:register', err);
      setFormError(err?.status === 409 ? 'Există deja un cont cu acest email.' : userMessage(err));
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
            value={values[field.key]}
            onChange={handleChange(field.key)}
            disabled={submitting}
            error={visibleErrors[field.key]}
          />
        ))}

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
