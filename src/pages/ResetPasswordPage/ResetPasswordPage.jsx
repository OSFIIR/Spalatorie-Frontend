/**
 * @fileoverview Pagina „Parolă nouă” (`/password/reset?token=...`), deschisă din linkul primit pe email.
 *
 * DE UNDE VINE TOKENUL?
 * Serverul trimite pe email un link de forma `…/password/reset?token=Ab3x…`. Tokenul e un șir aleator,
 * imposibil de ghicit, valabil 30 de minute și o singură dată. Îl citim din adresă și îl trimitem înapoi
 * împreună cu parola nouă, la `POST /auth/reset-password`.
 *
 * DE CE SCOATEM TOKENUL DIN BARA DE ADRESE?
 * Imediat ce pagina se deschide, înlocuim adresa cu `/password/reset` (fără token), cu
 * `window.history.replaceState`. Tokenul rămâne doar în memoria paginii. Așa nu rămâne în istoricul
 * browserului, nu apare pe ecran dacă cineva se uită peste umăr și nu e copiat din greșeală cu adresa.
 *
 * DE CE NU E „DOAR PENTRU VIZITATORI”, CA LOGIN-UL?
 * Dacă studentul e logat pe laptop și deschide linkul din email, o rută doar pentru vizitatori l-ar trimite
 * pe pagina principală, iar linkul s-ar pierde. După resetare, serverul închide oricum toate sesiunile
 * vechi, deci linkul „Intră în cont” face o reîncărcare completă a aplicației.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '@/api/authApi';
import { userMessage } from '@/api/errors';
import { logError } from '@/utils/logger';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, validatePassword } from '@/models/profileModel';
import AuthLayout from '@/components/AuthLayout/AuthLayout';
import FormField from '@/components/FormField/FormField';

/**
 * Citește tokenul din adresa curentă.
 *
 * DE CE NU `URLSearchParams`?
 * `URLSearchParams` transformă orice „+” în spațiu (așa erau codate spațiile în formularele vechi). Un
 * token în Base64 poate conține „+”, „/” și „=”, iar transformarea l-ar strica. Așa că luăm textul de după
 * `token=` exact cum e și decodăm doar secvențele de tip `%2B` (`decodeURIComponent` lasă „+” neatins).
 *
 * @returns {string} Tokenul sau text gol dacă lipsește.
 */
const readTokenFromUrl = () => {
  const query = window.location.search.replace(/^\?/, '');
  const pair = query.split('&').find((part) => part.startsWith('token='));
  if (!pair) return '';
  const raw = pair.slice('token='.length);
  try {
    return decodeURIComponent(raw);
  } catch {
    // o secvență `%` stricată: trimitem textul brut, serverul va spune dacă e valid
    return raw;
  }
};

const ResetPasswordPage = () => {
  /**
   * Tokenul e citit o singură dată, la prima desenare. Funcția din `useState(() => …)` rulează doar atunci,
   * deci tokenul nu se pierde după ce scoatem `?token=` din adresă.
   */
  const [token] = useState(readTokenFromUrl);
  const [values, setValues] = useState({ password: '', passwordConfirm: '' });
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, '', '/password/reset');
  }, []);

  const errors = validatePassword(values.password, values.passwordConfirm);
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
      await authApi.resetPassword(token, values.password);
      setDone(true);
    } catch (err) {
      logError('auth:reset-password', err);
      setFormError(userMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  /* Fără token în link nu avem ce trimite: probabil linkul a fost copiat incomplet. */
  if (!token) {
    return (
      <AuthLayout subtitle="Parolă nouă">
        <div className="auth-page__card" role="alert">
          <p className="auth-page__text">
            Linkul nu e complet. Deschide-l direct din email sau cere unul nou.
          </p>
          <Link to="/password/forgot" className="auth-page__submit auth-page__link-button">
            Cere un link nou
          </Link>
        </div>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout subtitle="Parolă nouă">
        <div className="auth-page__card" role="status">
          <p className="auth-page__text">Parola a fost schimbată.</p>
          <p className="auth-page__ok">
            Din motive de siguranță, ai fost delogat de pe toate dispozitivele. Intră în cont cu parola nouă.
          </p>
          {/* `<a>` simplu, nu `<Link>`: vrem o reîncărcare completă, ca sesiunea veche să dispară din aplicație. */}
          <a href="/login" className="auth-page__submit auth-page__link-button">
            Intră în cont
          </a>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      subtitle="Parolă nouă"
      footer={
        <>
          Linkul nu mai merge? <Link to="/password/forgot">Cere unul nou</Link>
        </>
      }
    >
      <form className="auth-page__card" onSubmit={handleSubmit} noValidate>
        <FormField
          label="Parola nouă"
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

        {formError && (
          <p role="alert" className="auth-page__error">
            {formError}
          </p>
        )}

        <button type="submit" className="auth-page__submit" disabled={submitting}>
          {submitting ? 'Se salvează...' : 'Salvează parola'}
        </button>
      </form>
    </AuthLayout>
  );
};

export default ResetPasswordPage;
