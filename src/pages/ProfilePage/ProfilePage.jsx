import { useState } from 'react';
import { FiUser, FiHome, FiLogOut } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { userMessage } from '../../api/errors';
import { logError } from '../../utils/logger';
import { DORM_SELECT_URL } from '../../utils/config';
import { PROFILE_FIELDS, cleanProfile, validateProfile } from '../../utils/profileModel';
import FormField from '../../components/FormField/FormField';
import './ProfilePage.scss';

const EDITABLE_KEYS = ['lastName', 'firstName', 'phone', 'room'];

const pickProfile = (user) => ({
  lastName: user?.lastName ?? '',
  firstName: user?.firstName ?? '',
  email: user?.email ?? '',
  phone: user?.phone ?? '',
  room: user?.room ?? '',
});

const ProfilePage = () => {
  const { user, updateProfile, logout } = useAuth();
  const saved = pickProfile(user);

  const [draft, setDraft] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'ok' | 'error', text }

  const values = draft ?? saved;
  const cleaned = cleanProfile(values);
  const errors = validateProfile(values);
  const hasErrors = Object.keys(errors).length > 0;
  const dirty = EDITABLE_KEYS.some((key) => cleaned[key] !== saved[key]);

  const handleChange = (key) => (e) => {
    setStatus(null);
    setDraft({ ...values, [key]: e.target.value });
  };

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
      // CE SE TRIMITE CĂTRE BACKEND:
      // - { lastName, firstName, phone, room } (emailul nu se trimite, nu se poate modifica)
      // CE SE CERE DE LA BACKEND:
      // - Profilul actualizat al utilizatorului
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
              value={values[field.key]}
              onChange={handleChange(field.key)}
              disabled={locked || saving}
              hint={locked ? 'Emailul folosit la înregistrare nu poate fi modificat.' : undefined}
              error={!locked && showErrors ? errors[field.key] : undefined}
            />
          );
        })}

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

      <section className="profile-page__card">
        <h3 className="profile-page__card-title">
          <FiHome size={18} aria-hidden="true" />
          Căminul
        </h3>
        <p className="profile-page__card-desc">
          Fiecare cămin are propriul site. Dacă te-ai mutat, alege noul cămin și vei fi redirecționat către site-ul lui.
        </p>
        {DORM_SELECT_URL ? (
          <a
            href={DORM_SELECT_URL}
            className="profile-page__btn profile-page__btn--primary"
          >
            Schimbă căminul
          </a>
        ) : (
          <button
            type="button"
            className="profile-page__btn profile-page__btn--primary"
            disabled
            title="Disponibil în curând"
          >
            Schimbă căminul
          </button>
        )}
      </section>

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
