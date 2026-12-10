/**
 * @fileoverview Un câmp de formular complet: etichetă, input, mesaj de eroare sau notă.
 *
 * `useId()` generează un id unic, ca `<label htmlFor>` să fie legat de input-ul lui (click pe etichetă
 * pune cursorul în câmp) și ca mesajul de eroare să fie citit de cititoarele de ecran (`aria-describedby`).
 *
 * `...inputProps` („rest”): orice alt prop (`value`, `onChange`, `autoComplete`...) e trimis direct
 * input-ului, deci componenta se folosește ca un `<input>` obișnuit.
 */
import { useId, useState } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import './FormField.scss';
import { t } from '@/i18n/i18n';

/**
 * @param {object} props
 * @param {string} props.label
 * @param {string} [props.error] Mesajul de eroare (are prioritate față de `hint`).
 * @param {string} [props.hint] O notă ajutătoare sub câmp.
 * @param {string} [props.type] Tipul input-ului (`text`, `email`, `password`...).
 */
const FormField = ({ label, error, hint, type = 'text', ...inputProps }) => {
  const id = useId();
  const messageId = `${id}-msg`;
  const message = error || hint;
  const [passwordVisible, setPasswordVisible] = useState(false);
  const input = (
    <input
      id={id}
      type={type === 'password' && passwordVisible ? 'text' : type}
      aria-invalid={Boolean(error)}
      aria-describedby={message ? messageId : undefined}
      className={`form-field__input ${error ? 'form-field__input--invalid' : ''}`}
      {...inputProps}
    />
  );

  return (
    <div className="form-field">
      <label htmlFor={id} className="form-field__label">
        {typeof label === 'string' ? t(label) : label}
      </label>
      {type === 'password' ? (
        <div className="form-field__control">
          {input}
          <button
            type="button"
            className="form-field__password-toggle"
            aria-label={passwordVisible ? 'Ascunde parola' : t('Afișează parola')}
            aria-pressed={passwordVisible}
            onClick={() => setPasswordVisible((visible) => !visible)}
            disabled={inputProps.disabled}
          >
            {passwordVisible
              ? <FiEyeOff aria-hidden="true" />
              : <FiEye aria-hidden="true" />}
          </button>
        </div>
      ) : input}
      {message && (
        <p
          id={messageId}
          className={error ? 'form-field__error' : 'form-field__hint'}
        >
          {message}
        </p>
      )}
    </div>
  );
};

export default FormField;
