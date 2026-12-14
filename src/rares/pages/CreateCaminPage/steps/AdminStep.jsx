/**
 * @fileoverview Pasul 1: contul administratorului (cel care completează formularul).
 *
 * Contul devine primul ADMIN al căminului și e aprobat automat. Cu el se loghează imediat după creare.
 *
 * CUM SUNT AȘEZATE CÂMPURILE
 * Câmpurile sunt grupate pe teme, fiecare grup cu titlul lui: cine ești (nume, prenume), cum te contactăm
 * (email, telefon), unde locuiești (camera) și parola contului. În fiecare grup, câmpurile stau perechi pe
 * același rând, așa că ochiul citește de la stânga la dreapta, rând cu rând.
 *
 * Explicațiile (ce cameră să scrii, cât de lungă e parola) stau sub titlul grupului, nu sub un singur câmp.
 * Așa cele două câmpuri de pe un rând au aceeași înălțime și rămân aliniate, chiar dacă doar unul are explicație.
 */
import FormField from '@rares/components/forms/FormField/FormField';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, PROFILE_FIELDS } from '@rares/models/profileModel';
import { t } from '@rares/i18n/i18n';

/**
 * Forma comună a props-urilor primite de fiecare pas.
 *
 * @typedef {object} StepForm
 * @property {Record<string, any>} values Valorile formularului.
 * @property {Record<string, any>} errors Erorile de afișat (goale până la primul „Continuă”).
 * @property {(key: string) => (e: import('react').ChangeEvent<HTMLInputElement>) => void} change Handler `onChange` pentru un câmp.
 * @property {(patch: Record<string, any>) => void} set Modifică mai multe câmpuri deodată.
 * @property {boolean} disabled Blochează câmpurile cât timp se trimite formularul.
 */

/** Definițiile câmpurilor de profil (etichetă, tip, autocompletare), după cheie. */
const FIELD = Object.fromEntries(PROFILE_FIELDS.map((field) => [field.key, field]));

/**
 * Grupurile de pe ecran, în ordinea afișării. `keys` sunt câmpurile de profil din grup;
 * grupul cu parola e scris separat mai jos, pentru că are două câmpuri speciale.
 */
const GROUPS = [
  { title: 'Date personale', keys: ['lastName', 'firstName'] },
  { title: 'Contact', keys: ['email', 'phone'], note: 'Folosește această adresă de email pentru autentificare.' },
  {
    title: 'Camera ta',
    keys: ['room'],
    note: 'Camera în care locuiești tu, în acest cămin. Poate fi și o cameră specială, de exemplu 12A, pe care o adaugi la pasul Camere.',
  },
];

/**
 * @param {{ form: StepForm }} props
 */
export default function AdminStep({ form }) {
  const { values, errors, change, disabled } = form;

  /**
   * Un câmp de profil, după cheia lui.
   *
   * @param {string} key
   */
  const profileField = (key) => {
    const field = FIELD[key];
    return (
      <FormField
        key={key}
        label={field.label}
        type={field.type}
        autoComplete={field.autoComplete}
        inputMode={field.inputMode}
        value={values[key]}
        onChange={change(key)}
        disabled={disabled}
        error={errors[key]}
      />
    );
  };

  return (
    <>
      <p className="create-camin__lead">
        {t('Vei fi')} <strong>{t('administratorul')}</strong>{' '}
        {t('căminului: aprobi studenții, setezi programul și anunți mentenanțele.')}{' '}
        {t('Contul tău e activ imediat după înregistrare.')}
      </p>

      {GROUPS.map(({ title, keys, note }) => (
        <section key={title} className="create-camin__group">
          <h3 className="create-camin__subtitle">{t(title)}</h3>
          {note && <p className="create-camin__note">{t(note)}</p>}
          <div className="create-camin__grid">{keys.map(profileField)}</div>
        </section>
      ))}

      <section className="create-camin__group">
        <h3 className="create-camin__subtitle">{t('Parola contului')}</h3>
        <p className="create-camin__note">
          {t('Între {min} și {max} de caractere.', { min: PASSWORD_MIN_LENGTH, max: PASSWORD_MAX_LENGTH })}
        </p>
        <div className="create-camin__grid">
          <FormField
            label={t('Parolă')}
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={change('password')}
            disabled={disabled}
            error={errors.password}
          />
          <FormField
            label={t('Confirmă parola')}
            type="password"
            autoComplete="new-password"
            value={values.passwordConfirm}
            onChange={change('passwordConfirm')}
            disabled={disabled}
            error={errors.passwordConfirm}
          />
        </div>
      </section>
    </>
  );
}
