/**
 * @fileoverview Pagina de profil (`/profil`): datele personale, schimbarea parolei (`ChangePasswordCard`),
 * schimbarea căminului (`ChangeCaminCard`), deconectare.
 *
 * CAMERA
 * Camera se alege din camerele căminului tău (`useRoomOptions` + `RoomPicker`): scrii primele caractere
 * sau deschizi toată lista. Așa nu poți salva o cameră care nu există în cămin.
 *
 * CĂMIN ȘTERS
 * Dacă căminul userului a fost șters (`useCaminStatus` dă `"deleted"`), singurul lucru util pe care îl
 * poate face e să-și aleagă alt cămin. De aceea mutăm cardul „Schimbă căminul” primul, imediat sub titlu.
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
import { useCaminStatus } from '@/hooks/useCaminStatus';
import { userMessage } from '@/api/errors';
import { toast_error, toast_success } from '@/utils/Toasts';
import ChangeCaminCard from './ChangeCaminCard';
import ChangePasswordCard from './ChangePasswordCard';
import AccountDataCard from './AccountDataCard';
import EmailingCard from './EmailingCard';
import { PROFILE_FIELDS, cleanProfile, validateProfile } from '@/models/profileModel';
import FormField from '@/components/FormField/FormField';
import RoomPicker from '@/components/RoomPicker/RoomPicker';
import { useRoomOptions } from '@/hooks/useRoomOptions';
import { matchRoom, roomChoiceError } from '@/models/roomsModel';
import './ProfilePage.scss';
import { t } from '@/i18n/i18n';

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
  const caminDeleted = useCaminStatus() === 'deleted';
  const saved = pickProfile(user);

  const [draft, setDraft] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  const values = draft ?? saved;
  const cleaned = cleanProfile(values);
  const rooms = useRoomOptions(user?.camin);
  // Camera e verificată față de lista căminului doar dacă a fost schimbată: una veche, salvată înainte
  // de liste, nu trebuie să blocheze salvarea altor date.
  const roomError = cleaned.room !== saved.room ? roomChoiceError(values.room, rooms.options) : null;
  const errors = { ...validateProfile(values), ...(roomError ? { room: roomError } : {}) };
  const hasErrors = Object.keys(errors).length > 0;
  const dirty = EDITABLE_KEYS.some((key) => cleaned[key] !== saved[key]);
  const needsReapproval = user?.role === 'USER';

  /**
   * @param {string} key Câmpul modificat; prima modificare creează draft-ul.
   */
  const handleChange = (key) => (e) => {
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
    try {
      await updateProfile({
        lastName: cleaned.lastName,
        firstName: cleaned.firstName,
        phone: cleaned.phone,
        // Forma exactă din listă („mansardă” → „Mansardă”), ca serverul să recunoască camera.
        room: matchRoom(cleaned.room, rooms.options ?? []) ?? cleaned.room,
      });
      setDraft(null);
      setShowErrors(false);
      toast_success(t('Profilul a fost actualizat.'));
    } catch (err) {
      toast_error(userMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="profile-page">
      <h2 className="profile-page__title">
        <FiUser size={24} aria-hidden="true" />
        {t('Profilul meu')}
      </h2>

      {caminDeleted && <ChangeCaminCard />}

      <form className="profile-page__card" onSubmit={handleSubmit} noValidate>
        {PROFILE_FIELDS.map((field) => {
          if (field.key === 'room') {
            return (
              <RoomPicker
                key="room"
                label={t(field.label)}
                value={values.room}
                onChange={(room) => setDraft({ ...values, room })}
                options={rooms.options}
                loading={rooms.loading}
                disabled={saving}
                error={showErrors ? errors.room : undefined}
              />
            );
          }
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
              hint={locked ? t('Emailul folosit la înregistrare nu poate fi modificat.') : undefined}
              error={!locked && showErrors ? errors[field.key] : undefined}
            />
          );
        })}

        {needsReapproval && dirty && (
          <p className="profile-page__status">
            {t('După salvare, contul trebuie aprobat din nou de un administrator.')}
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
            }}
          >
            {t('Renunță')}
          </button>
          <button
            type="submit"
            className="profile-page__btn profile-page__btn--primary"
            disabled={!dirty || saving}
          >
            {saving ? t('Se salvează...') : t('Salvează')}
          </button>
        </div>
      </form>

      <ChangePasswordCard />

      <EmailingCard />

      {!caminDeleted && <ChangeCaminCard />}

      <AccountDataCard />

      <button
        type="button"
        className="profile-page__logout"
        onClick={logout}
      >
        <FiLogOut size={18} aria-hidden="true" />
        {t('Deconectare')}
      </button>
    </div>
  );
};

export default ProfilePage;
