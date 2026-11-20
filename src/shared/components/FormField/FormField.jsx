import { useId } from 'react';
import './FormField.scss';

/** Câmp de formular cu etichetă, mesaj de eroare și (opțional) o notă sub el. */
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
