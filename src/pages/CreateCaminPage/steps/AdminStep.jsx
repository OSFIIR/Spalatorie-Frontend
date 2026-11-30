/**
 * @fileoverview Pasul 1: contul administratorului (cel care completează formularul).
 *
 * Contul devine primul ADMIN al căminului și e aprobat automat. Cu el se loghează imediat după creare.
 */
import FormField from '@/components/FormField/FormField';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, PROFILE_FIELDS } from '@/models/profileModel';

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

/**
 * @param {{ form: StepForm }} props
 */
export default function AdminStep({ form }) {
  const { values, errors, change, disabled } = form;

  return (
    <>
      <p className="create-camin__lead">
        Vei fi <strong>administratorul</strong> căminului: aprobi studenții, setezi programul și anunți mentenanțele.
        Contul tău e activ imediat după înregistrare.
      </p>

      <div className="create-camin__grid">
        {PROFILE_FIELDS.map((field) => (
          <FormField
            key={field.key}
            label={field.label}
            type={field.type}
            autoComplete={field.autoComplete}
            inputMode={field.inputMode}
            value={values[field.key]}
            onChange={change(field.key)}
            disabled={disabled}
            error={errors[field.key]}
            hint={field.key === 'room' ? 'Camera în care locuiești tu, în acest cămin.' : undefined}
          />
        ))}
        <FormField
          label="Parolă"
          type="password"
          autoComplete="new-password"
          value={values.password}
          onChange={change('password')}
          disabled={disabled}
          error={errors.password}
          hint={`Între ${PASSWORD_MIN_LENGTH} și ${PASSWORD_MAX_LENGTH} de caractere.`}
        />
        <FormField
          label="Confirmă parola"
          type="password"
          autoComplete="new-password"
          value={values.passwordConfirm}
          onChange={change('passwordConfirm')}
          disabled={disabled}
          error={errors.passwordConfirm}
        />
      </div>
    </>
  );
}
