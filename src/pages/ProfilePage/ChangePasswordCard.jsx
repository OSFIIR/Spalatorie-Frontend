/**
 * @fileoverview Cardul „Parola” din profil: userul logat își alege o parolă nouă.
 *
 * CUM FUNCȚIONEAZĂ
 * Userul scrie parola nouă de două ori (ca să nu greșească o literă și să rămână blocat afară). Validăm în
 * browser aceleași reguli ca serverul (8–72 de caractere, cele două la fel) și apoi trimitem parola la
 * `PUT /auth/update`. După succes golim câmpurile, ca parola să nu rămână scrisă pe ecran.
 *
 * CE NU SE ÎNTÂMPLĂ
 * - Contul NU trebuie reaprobat de admin: schimbarea parolei nu modifică datele vizibile adminului.
 * - Sesiunea curentă rămâne deschisă, deci nu trebuie să te loghezi din nou.
 *
 * AI UITAT PAROLA? Pentru asta e pagina „Ai uitat parola?” de la login (linkul pe email). Aici schimbi parola
 * când ești deja logat.
 */
import { useState } from 'react';
import { FiLock } from 'react-icons/fi';
import { useSession } from '@/context/SessionProvider';
import { authApi } from '@/api/authApi';
import { userMessage } from '@/api/errors';
import { logError } from '@/utils/logger';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, validatePassword } from '@/models/profileModel';
import FormField from '@/components/FormField/FormField';

/** Valorile goale ale formularului (și după o salvare reușită). */
const EMPTY = { password: '', passwordConfirm: '' };

/**
 * @returns {import('react').JSX.Element}
 */
const ChangePasswordCard = () => {
  const { user } = useSession();
  const [values, setValues] = useState(EMPTY);
  /** Arătăm erorile de validare abia după prima încercare de salvare, nu cât timp userul scrie. */
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  /** Mesajul de după salvare: `{ type: 'ok' | 'error', text }`, sau `null`. */
  const [status, setStatus] = useState(null);

  const errors = validatePassword(values.password, values.passwordConfirm);
  const visible = showErrors ? errors : {};
  const empty = !values.password && !values.passwordConfirm;

  /** @param {'password' | 'passwordConfirm'} key */
  const handleChange = (key) => (e) => {
    setStatus(null);
    setValues((v) => ({ ...v, [key]: e.target.value }));
  };

  /** @param {import('react').FormEvent} e */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || empty) return;
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }

    setSaving(true);
    setStatus(null);
    try {
      await authApi.changePassword(user.email, values.password);
      setValues(EMPTY);
      setShowErrors(false);
      setStatus({ type: 'ok', text: 'Parola a fost schimbată. Data viitoare intri în cont cu parola nouă.' });
    } catch (err) {
      logError('profile:change-password', err);
      setStatus({ type: 'error', text: userMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="profile-page__card" onSubmit={handleSubmit} noValidate>
      <h3 className="profile-page__card-title">
        <FiLock size={18} aria-hidden="true" />
        Parola
      </h3>
      <p className="profile-page__card-desc">
        Alege o parolă nouă pentru cont. Contul nu trebuie aprobat din nou după schimbare.
      </p>

      {/* Câmp ascuns cu emailul: managerul de parole al browserului știe astfel pentru ce cont salvează parola nouă. */}
      <input type="email" name="username" autoComplete="username" value={user?.email ?? ''} readOnly hidden />

      <FormField
        label="Parola nouă"
        type="password"
        autoComplete="new-password"
        value={values.password}
        onChange={handleChange('password')}
        disabled={saving}
        error={visible.password}
        hint={`Între ${PASSWORD_MIN_LENGTH} și ${PASSWORD_MAX_LENGTH} de caractere.`}
      />
      <FormField
        label="Confirmă parola nouă"
        type="password"
        autoComplete="new-password"
        value={values.passwordConfirm}
        onChange={handleChange('passwordConfirm')}
        disabled={saving}
        error={visible.passwordConfirm}
      />

      {status && (
        <p role="status" className={`profile-page__status profile-page__status--${status.type}`}>
          {status.text}
        </p>
      )}

      <button
        type="submit"
        className="profile-page__btn profile-page__btn--primary"
        disabled={saving || empty}
      >
        {saving ? 'Se salvează...' : 'Schimbă parola'}
      </button>
    </form>
  );
};

export default ChangePasswordCard;
