/**
 * @fileoverview Pagina „Ai uitat parola?” (`/password/forgot`): studentul scrie emailul și primește un link.
 *
 * CE SE ÎNTÂMPLĂ LA TRIMITERE
 * 1. Trimitem emailul la `POST /auth/forgot-password`.
 * 2. Dacă emailul are cont, serverul trimite un link valabil 30 de minute.
 * 3. Serverul răspunde „OK” ÎNTOTDEAUNA, chiar dacă emailul nu există. Altfel oricine ar putea afla,
 *    încercând adrese la rând, cine are cont. De aceea mesajul de după trimitere e neutru:
 *    „Dacă există un cont cu acest email…”.
 *
 * LIMITA DE ÎNCERCĂRI
 * Serverul acceptă doar câteva cereri la 15 minute de pe același calculator (ca nimeni să nu poată
 * umple inbox-ul cuiva cu emailuri). Peste limită primim `TooManyRequests`, tradus de `userMessage`.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '@/api/authApi';
import { userMessage } from '@/api/errors';
import { logError } from '@/utils/logger';
import { EMAIL_RE } from '@/models/profileModel';
import AuthLayout from '@/components/AuthLayout/AuthLayout';
import FormField from '@/components/FormField/FormField';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  /** Arătăm erorile de validare abia după prima încercare de trimitere, nu cât timp scrie. */
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  /** Adresa la care am trimis, ca s-o arătăm în mesajul de confirmare. `null` = încă n-am trimis. */
  const [sentTo, setSentTo] = useState(null);

  const cleanEmail = email.trim().toLowerCase();
  const emailError = EMAIL_RE.test(cleanEmail) ? null : 'Adresa de email nu este validă.';

  const handleSubmit = async (e) => {
    // fără asta, browserul ar reîncărca pagina la trimiterea formularului
    e.preventDefault();
    if (submitting) return;
    if (emailError) {
      setShowErrors(true);
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await authApi.forgotPassword(cleanEmail);
      setSentTo(cleanEmail);
    } catch (err) {
      logError('auth:forgot-password', err);
      setFormError(userMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      subtitle="Resetare parolă"
      footer={
        <>
          Ți-ai amintit parola? <Link to="/login">Intră în cont</Link>
        </>
      }
    >
      {sentTo ? (
        <div className="auth-page__card" role="status">
          <p className="auth-page__text">
            Dacă există un cont cu adresa <strong>{sentTo}</strong>, ți-am trimis un link pentru o parolă nouă.
          </p>
          <p className="auth-page__ok">
            Linkul e valabil 30 de minute și merge o singură dată. Dacă nu-l vezi, verifică și folderul Spam.
          </p>
          <button
            type="button"
            className="auth-page__secondary"
            onClick={() => {
              setSentTo(null);
              setShowErrors(false);
            }}
          >
            Trimite din nou
          </button>
        </div>
      ) : (
        <form className="auth-page__card" onSubmit={handleSubmit} noValidate>
          <p className="auth-page__text">
            Scrie emailul contului. Îți trimitem un link de unde îți alegi o parolă nouă.
          </p>

          <FormField
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setFormError(null);
              setEmail(e.target.value);
            }}
            disabled={submitting}
            error={showErrors ? emailError : null}
          />

          {formError && (
            <p role="alert" className="auth-page__error">
              {formError}
            </p>
          )}

          <button type="submit" className="auth-page__submit" disabled={submitting}>
            {submitting ? 'Se trimite...' : 'Trimite linkul'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
