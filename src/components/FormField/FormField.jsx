/**
 * @fileoverview Un câmp de formular complet: etichetă, input, mesaj de eroare sau notă.
 *
 * `useId()` generează un id unic, ca `<label htmlFor>` să fie legat de input-ul lui (click pe etichetă
 * pune cursorul în câmp) și ca mesajul de eroare să fie citit de cititoarele de ecran (`aria-describedby`).
 *
 * `...inputProps` („rest”): orice alt prop (`value`, `onChange`, `autoComplete`...) e trimis direct
 * input-ului, deci componenta se folosește ca un `<input>` obișnuit.
 */
import { useId } from 'react';
import './FormField.scss';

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

  return (
    <div className="form-field">
      <label htmlFor={id} className="form-field__label">
        {label}
      </label>
      <input
        id={id}
        type={type}
        aria-invalid={Boolean(error)}
        aria-describedby={message ? messageId : undefined}
        className={`form-field__input ${error ? 'form-field__input--invalid' : ''}`}
        {...inputProps}
      />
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
