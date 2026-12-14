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
import { authApi } from '@rares/api/authApi';
import { userMessage } from '@rares/api/errors';
import { toast_error } from '@rares/utils/Toasts';
import { EMAIL_RE } from '@rares/models/profileModel';
import AuthLayout from '@rares/components/layout/AuthLayout/AuthLayout';
import FormField from '@rares/components/forms/FormField/FormField';
import { t } from '@rares/i18n/i18n';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  /** Arătăm erorile de validare abia după prima încercare de trimitere, nu cât timp scrie. */
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  /** Adresa la care am trimis, ca s-o arătăm în mesajul de confirmare. `null` = încă n-am trimis. */
  const [sentTo, setSentTo] = useState(null);

  const cleanEmail = email.trim().toLowerCase();
  const emailError = EMAIL_RE.test(cleanEmail) ? null : t('Adresa de email nu este validă.');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (emailError) {
      setShowErrors(true);
      return;
    }

    setSubmitting(true);
    try {
      await authApi.forgotPassword(cleanEmail);
      setSentTo(cleanEmail);
    } catch (err) {
      toast_error(userMessage(err));
    }
    setSubmitting(false);
  };

  return (
    <AuthLayout
      subtitle={t('Resetare parolă')}
      footer={
        <>
          {t('Ți-ai amintit parola?')} <Link to="/login">{t('Intră în cont')}</Link>
        </>
      }
    >
      {sentTo ? (
        <div className="auth-page__card" role="status">
          <p className="auth-page__text">
            {t('Dacă există un cont cu adresa')} <strong>{sentTo}</strong>
            {t(', ți-am trimis un link pentru o parolă nouă.')}
          </p>
          <p className="auth-page__ok">
            {t('Linkul e valabil 30 de minute și merge o singură dată. Dacă nu-l vezi, verifică și folderul Spam.')}
          </p>
          <button
            type="button"
            className="auth-page__secondary"
            onClick={() => {
              setSentTo(null);
              setShowErrors(false);
            }}
          >
            {t('Trimite din nou')}
          </button>
        </div>
      ) : (
        <form className="auth-page__card" onSubmit={handleSubmit} noValidate>
          <p className="auth-page__text">
            {t('Scrie emailul contului. Îți trimitem un link de unde îți alegi o parolă nouă.')}
          </p>

          <FormField
            label={t('Email')}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
            error={showErrors ? emailError : null}
          />

          <button type="submit" className="auth-page__submit" disabled={submitting}>
            {submitting ? t('Se trimite...') : 'Trimite linkul'}
          </button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ForgotPasswordPage;
