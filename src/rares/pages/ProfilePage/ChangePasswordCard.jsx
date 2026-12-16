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
import { useSession } from '@rares/context/SessionProvider';
import { authApi } from '@rares/api/authApi';
import { userMessage } from '@rares/api/errors';
import { toast_error, toast_success } from '@rares/utils/Toasts';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, validatePassword } from '@rares/models/profileModel';
import FormField from '@rares/components/forms/FormField/FormField';
import { t } from '@rares/i18n/i18n';
import SaveError from '@rares/components/ui/SaveError/SaveError';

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
  /** Mesajul „Nu s-a salvat” din formular, după o salvare eșuată (`null` = nicio eroare). */
  const [saveError, setSaveError] = useState(null);

  const errors = validatePassword(values.password, values.passwordConfirm);
  const visible = showErrors ? errors : {};
  const empty = !values.password && !values.passwordConfirm;

  /** @param {'password' | 'passwordConfirm'} key */
  const handleChange = (key) => (e) => {
    setSaveError(null);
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
    setSaveError(null);
    try {
      await authApi.changePassword(user.email, values.password);
      setValues(EMPTY);
      setShowErrors(false);
      toast_success(t('Parola a fost schimbată. Data viitoare intri în cont cu parola nouă.'));
    } catch (err) {
      const message = userMessage(err);
      toast_error(message);
      // Pe lângă toast, mesajul rămâne în formular, ca userul să vadă clar că modificarea nu s-a păstrat.
      setSaveError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="profile-page__card" onSubmit={handleSubmit} noValidate>
      <h3 className="profile-page__card-title">
        <FiLock size={18} aria-hidden="true" />
        {t('Parola')}
      </h3>
      <p className="profile-page__card-desc">
        {t('Alege o parolă nouă pentru cont. Contul nu trebuie aprobat din nou după schimbare.')}
      </p>

      {/* Câmp ascuns cu emailul: managerul de parole al browserului știe astfel pentru ce cont salvează parola nouă. */}
      <input type="email" name="username" autoComplete="username" value={user?.email ?? ''} readOnly hidden />

      <FormField
        label={t('Parola nouă')}
        type="password"
        autoComplete="new-password"
        value={values.password}
        onChange={handleChange('password')}
        disabled={saving}
        error={visible.password}
        hint={t('Între {min} și {max} de caractere.', { min: PASSWORD_MIN_LENGTH, max: PASSWORD_MAX_LENGTH })}
      />
      <FormField
        label={t('Confirmă parola nouă')}
        type="password"
        autoComplete="new-password"
        value={values.passwordConfirm}
        onChange={handleChange('passwordConfirm')}
        disabled={saving}
        error={visible.passwordConfirm}
      />

      <SaveError message={saveError} />

      <button type="submit" className="profile-page__btn profile-page__btn--primary" disabled={saving || empty}>
        {saving ? t('Se salvează...') : t('Schimbă parola')}
      </button>
    </form>
  );
};

export default ChangePasswordCard;
