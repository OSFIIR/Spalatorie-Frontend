/**
 * @fileoverview Pagina de profil (`/profil`): datele personale, schimbarea parolei (`ChangePasswordCard`),
 * schimbarea căminului (`ChangeCaminCard`), deconectare.
 *
 * DRAFT vs. SALVAT
 * `saved` sunt datele userului din sesiune. `draft` e varianta modificată în formular, `null` cât
 * timp nu s-a atins nimic. Ce se afișează e `draft ?? saved`. Așa:
 * - butoanele „Salvează/Renunță” sunt active doar dacă ceva diferă (`dirty`);
 * - „Renunță” înseamnă doar `setDraft(null)`;
 * - după salvare, sesiunea are datele noi, iar `draft` revine la `null`.
 *
 * Emailul nu poate fi schimbat (e identificatorul contului). Un student care își schimbă datele trebuie
 * aprobat din nou de admin, așa că îl avertizăm înainte.
 */
import { useState } from 'react';
import { FiUser, FiLogOut } from 'react-icons/fi';
import { useSession } from '@/context/SessionProvider';
import { userMessage } from '@/api/errors';
import { logError } from '@/utils/logger';
import ChangeCaminCard from './ChangeCaminCard';
import ChangePasswordCard from './ChangePasswordCard';
import AccountDataCard from './AccountDataCard';
import { PROFILE_FIELDS, cleanProfile, validateProfile } from '@/models/profileModel';
import FormField from '@/components/FormField/FormField';
import './ProfilePage.scss';

/** Câmpurile pe care userul le poate modifica (emailul nu). */
const EDITABLE_KEYS = ['lastName', 'firstName', 'phone', 'room'];

/**
 * Extrage din user câmpurile formularului.
 *
 * @param {object | null} user
 * @returns {{ lastName: string, firstName: string, email: string, phone: string, room: string }}
 */
const pickProfile = (user) => ({
  lastName: user?.lastName ?? '',
  firstName: user?.firstName ?? '',
  email: user?.email ?? '',
  phone: user?.phone ?? '',
  room: user?.room ?? '',
});

/**
 * @returns {import('react').JSX.Element}
 */
const ProfilePage = () => {
  const { user, updateProfile, logout } = useSession();
  const saved = pickProfile(user);

  const [draft, setDraft] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  const values = draft ?? saved;
  const cleaned = cleanProfile(values);
  const errors = validateProfile(values);
  const hasErrors = Object.keys(errors).length > 0;
  const dirty = EDITABLE_KEYS.some((key) => cleaned[key] !== saved[key]);
  const needsReapproval = user?.role === 'USER';

  /**
   * @param {string} key Câmpul modificat; prima modificare creează draft-ul.
   */
  const handleChange = (key) => (e) => {
    setStatus(null);
    setDraft({ ...values, [key]: e.target.value });
  };

  /**
   * Salvează doar dacă s-a schimbat ceva și datele sunt valide.
   *
   * @param {import('react').FormEvent} e
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!dirty || saving) return;
    if (hasErrors) {
      setShowErrors(true);
      return;
    }

    setSaving(true);
    setStatus(null);
    try {
      await updateProfile({
        lastName: cleaned.lastName,
        firstName: cleaned.firstName,
        phone: cleaned.phone,
        room: cleaned.room,
      });
      setDraft(null);
      setShowErrors(false);
      setStatus({ type: 'ok', text: 'Profilul a fost actualizat.' });
    } catch (err) {
      logError('profile:update', err);
      setStatus({ type: 'error', text: userMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile-page">
      <h2 className="profile-page__title">
        <FiUser size={24} aria-hidden="true" />
        Profilul meu
      </h2>

      <form className="profile-page__card" onSubmit={handleSubmit} noValidate>
        {PROFILE_FIELDS.map((field) => {
          const locked = field.key === 'email';
          return (
            <FormField
              key={field.key}
              label={field.label}
              type={field.type}
              autoComplete={field.autoComplete}
              inputMode={field.inputMode}
              value={values[field.key]}
              onChange={handleChange(field.key)}
              disabled={locked || saving}
              hint={locked ? 'Emailul folosit la înregistrare nu poate fi modificat.' : undefined}
              error={!locked && showErrors ? errors[field.key] : undefined}
            />
          );
        })}

        {needsReapproval && dirty && (
          <p className="profile-page__status">
            După salvare, contul trebuie aprobat din nou de un administrator.
          </p>
        )}

        {status && (
          <p
            role="status"
            className={`profile-page__status profile-page__status--${status.type}`}
          >
            {status.text}
          </p>
        )}

        <div className="profile-page__actions">
          <button
            type="button"
            className="profile-page__btn profile-page__btn--secondary"
            disabled={!dirty || saving}
            onClick={() => {
              setDraft(null);
              setShowErrors(false);
              setStatus(null);
            }}
          >
            Renunță
          </button>
          <button
            type="submit"
            className="profile-page__btn profile-page__btn--primary"
            disabled={!dirty || saving}
          >
            {saving ? 'Se salvează...' : 'Salvează'}
          </button>
        </div>
      </form>

      <ChangePasswordCard />

      <ChangeCaminCard />

      <AccountDataCard />

      <button
        type="button"
        className="profile-page__logout"
        onClick={logout}
      >
        <FiLogOut size={18} aria-hidden="true" />
        Deconectare
      </button>
    </div>
  );
};

export default ProfilePage;
