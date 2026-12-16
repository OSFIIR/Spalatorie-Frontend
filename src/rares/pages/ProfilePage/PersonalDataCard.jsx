/**
 * @fileoverview Secțiunea „Date personale” din profil (`/profil`): numele, telefonul și camera.
 *
 * CAMERA
 * Camera se alege din camerele căminului tău (`useRoomOptions` + `RoomPicker`): scrii primele caractere
 * sau deschizi toată lista. Așa nu poți salva o cameră care nu există în cămin.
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
import { FiUser } from 'react-icons/fi';
import { useSession } from '@rares/context/SessionProvider';
import { userMessage } from '@rares/api/errors';
import { toast_error, toast_success } from '@rares/utils/Toasts';
import { PROFILE_FIELDS, cleanProfile, validateProfile } from '@rares/models/profileModel';
import FormField from '@rares/components/forms/FormField/FormField';
import RoomPicker from '@rares/components/forms/RoomPicker/RoomPicker';
import { useRoomOptions } from '@rares/hooks/useRoomOptions';
import { matchRoom, roomChoiceError } from '@rares/models/roomsModel';
import { t } from '@rares/i18n/i18n';
import SaveError from '@rares/components/ui/SaveError/SaveError';

/** Câmpurile pe care userul le poate modifica (emailul nu). */
/**
 * Ordinea câmpurilor: numele, apoi emailul și telefonul (datele de contact, împreună), apoi camera.
 * Pe ecran lat câmpurile stau câte două pe rând: Nume | Prenume, Email | Telefon, Cameră.
 */
const FIELD_ORDER = ['lastName', 'firstName', 'email', 'phone', 'room'];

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
const PersonalDataCard = () => {
  const { user, updateProfile } = useSession();
  const saved = pickProfile(user);

  const [draft, setDraft] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  /** Mesajul „Nu s-a salvat” din formular, după o salvare eșuată (`null` = nicio eroare). */
  const [saveError, setSaveError] = useState(null);

  const values = draft ?? saved;
  const cleaned = cleanProfile(values);
  const rooms = useRoomOptions(user?.camin);
  // Camera e verificată față de lista căminului doar dacă a fost schimbată: una veche, salvată înainte
  // de liste, nu trebuie să blocheze salvarea altor date.
  const roomError = cleaned.room !== saved.room ? roomChoiceError(values.room, rooms.options) : null;
  const errors = {
    ...validateProfile(values),
    ...(roomError ? { room: roomError } : {}),
  };
  const hasErrors = Object.keys(errors).length > 0;
  const dirty = EDITABLE_KEYS.some((key) => cleaned[key] !== saved[key]);
  const needsReapproval = user?.role === 'USER';

  /**
   * @param {string} key Câmpul modificat; prima modificare creează draft-ul.
   */
  const handleChange = (key) => (e) => {
    setSaveError(null);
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
    setSaveError(null);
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
        <FiUser size={18} aria-hidden="true" />
        {t('Date personale')}
      </h3>

      {FIELD_ORDER.map((key) => PROFILE_FIELDS.find((f) => f.key === key)).map((field) => {
        if (field.key === 'room') {
          return (
            <RoomPicker
              key="room"
              label={t(field.label)}
              value={values.room}
              onChange={(room) => {
                setSaveError(null);
                setDraft({ ...values, room });
              }}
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
        <p className="profile-page__status">{t('După salvare, contul trebuie aprobat din nou de un administrator.')}</p>
      )}

      <SaveError message={saveError} />

      <div className="profile-page__actions">
        <button
          type="button"
          className="profile-page__btn profile-page__btn--secondary"
          disabled={!dirty || saving}
          onClick={() => {
            setDraft(null);
            setShowErrors(false);
            setSaveError(null);
          }}
        >
          {t('Renunță')}
        </button>
        <button type="submit" className="profile-page__btn profile-page__btn--primary" disabled={!dirty || saving}>
          {saving ? t('Se salvează...') : t('Salvează')}
        </button>
      </div>
    </form>
  );
};

export default PersonalDataCard;
