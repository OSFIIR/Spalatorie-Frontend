/**
 * @fileoverview Pagina „Înregistrează-ți căminul” (`/camin-nou`): creează un cămin și contul adminului lui.
 *
 * CE SE TRIMITE
 * Un singur formular are trei părți:
 * 1. contul adminului (nume, email, telefon, cameră, parolă), care devine primul ADMIN al căminului;
 * 2. setările căminului (email Gmail pentru notificări + parola lui de aplicație, program, limite,
 *    nr. de mașini/uscătoare, locuri pe cameră, intervalele de camere);
 * 3. documentele (regulamentul), încărcate ca fișiere.
 * Totul pleacă într-o cerere `multipart/form-data` (JSON + fișiere), apoi facem login automat.
 *
 * VALIDARE
 * `validate(values)` întoarce toate erorile odată (obiect câmp → mesaj). Pentru intervalele de camere,
 * `errors.camere` e o listă, câte un mesaj pe rând. Camera adminului trebuie să cadă într-un interval.
 *
 * LISTE ÎN STATE (intervale de camere, documente)
 * În React nu modificăm direct un array din state (`push`), ci creăm unul nou (`[...vechi, nou]`,
 * `filter`, `map`). Altfel React nu observă schimbarea și nu redesenează.
 * Documentele primesc un `key` unic (`crypto.randomUUID()`), ca React să știe ce rând ștergem.
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSession } from '@/context/SessionProvider';
import { MAX_MACHINES } from '@/config/features';
import { caminApi } from '@/api/caminApi';
import { joinName } from '@/models/userModel';
import { userMessage } from '@/api/errors';
import { logError } from '@/utils/logger';
import {
  PROFILE_FIELDS,
  EMPTY_PROFILE,
  PASSWORD_MIN_LENGTH,
  EMAIL_RE,
  cleanProfile,
  validateProfile,
  validatePassword,
} from '@/models/profileModel';
import { CAMINE, DEFAULT_CAMIN, GMAIL_LIMIT_HINT } from '@/config/env';
import AuthLayout from '@/components/AuthLayout/AuthLayout';
import FormField from '@/components/FormField/FormField';
import './CreateCaminPage.scss';

/** Camera: 1–3 cifre. */
const ROOM_RE = /^\d{1,3}$/;
/** Tipurile de fișiere acceptate pentru documente (atributul `accept` al input-ului). */
const DOC_ACCEPT = '.pdf,.doc,.docx,.png,.jpg,.jpeg';
/** Mărimea maximă a unui document: 10 MB. */
const DOC_MAX_BYTES = 10 * 1024 * 1024;

/**
 * @param {number} bytes
 * @returns {string} Ex. „1.2 MB” sau „350 KB”.
 */
const formatSize = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/**
 * @param {string} value Ora dintr-un `<input type="time">`, ex. `08:30`.
 * @returns {number} Minute de la miezul nopții sau `NaN` dacă e invalidă.
 */
const toMinutes = (value) => {
  const [h, m] = String(value ?? '').split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : NaN;
};

/**
 * @param {string} value
 * @returns {number} Numărul, sau `NaN` dacă textul nu conține doar cifre.
 */
const toInt = (value) => (/^\d+$/.test(String(value).trim()) ? Number(value) : NaN);

/**
 * @param {string} value
 * @param {number} min
 * @param {string} label Numele câmpului, pentru mesaj.
 * @returns {string | null} Mesajul de eroare sau `null`.
 */
const intError = (value, min, label) => {
  const n = toInt(value);
  return Number.isInteger(n) && n >= min ? null : `${label} trebuie să fie cel puțin ${min}.`;
};

/** Valorile de pornire ale formularului (unele precompletate cu setări uzuale). */
const INITIAL = {
  ...EMPTY_PROFILE,
  password: '',
  passwordConfirm: '',
  accepted: false,
  caminName: DEFAULT_CAMIN,
  caminEmail: '',
  caminPassword: '',
  startTime: '08:00',
  endTime: '22:00',
  intervaleMax: '4',
  nrMaxZile: '7',
  nrMasini: '3',
  nrUscatoare: '1',
  nrLocCamera: '3',
  camere: [{ cameraStart: '', cameraEnd: '' }],
  documents: [],
};

/**
 * Verifică tot formularul.
 *
 * @param {typeof INITIAL} v
 * @returns {Record<string, string | Array<string | null>>} Erorile; obiect gol = valid.
 */
const validate = (v) => {
  const errors = {
    ...validateProfile(v),
    ...validatePassword(v.password, v.passwordConfirm),
  };
  if (!v.accepted) errors.accepted = 'Trebuie să accepți regulamentul.';
  if (!CAMINE.includes(v.caminName)) errors.caminName = 'Alege căminul.';
  if (!EMAIL_RE.test(v.caminEmail.trim())) errors.caminEmail = 'Adresa de email nu este validă.';
  if (v.caminPassword.length < 6) errors.caminPassword = 'Parola trebuie să aibă cel puțin 6 caractere.';

  const start = toMinutes(v.startTime);
  const end = toMinutes(v.endTime);
  if (!Number.isFinite(start)) errors.startTime = 'Alege ora de început.';
  if (!Number.isFinite(end)) errors.endTime = 'Alege ora de final.';
  else if (Number.isFinite(start) && start >= end) errors.endTime = 'Ora de final trebuie să fie după ora de început.';

  const checks = {
    intervaleMax: intError(v.intervaleMax, 1, 'Numărul de intervale'),
    nrMaxZile: intError(v.nrMaxZile, 1, 'Numărul de zile'),
    nrMasini: intError(v.nrMasini, 1, 'Numărul de mașini'),
    nrUscatoare: intError(v.nrUscatoare, 0, 'Numărul de uscătoare'),
    nrLocCamera: intError(v.nrLocCamera, 1, 'Numărul de locuri'),
  };
  Object.entries(checks).forEach(([key, msg]) => {
    if (msg) errors[key] = msg;
  });
  if (!checks.nrMasini && toInt(v.nrMasini) > MAX_MACHINES) {
    errors.nrMasini = `Pot fi cel mult ${MAX_MACHINES} mașini de spălat.`;
  }
  if (!checks.nrUscatoare && toInt(v.nrUscatoare) > MAX_MACHINES) {
    errors.nrUscatoare = `Pot fi cel mult ${MAX_MACHINES} uscătoare.`;
  }

  const roomErrors = v.camere.map(({ cameraStart, cameraEnd }) => {
    if (!ROOM_RE.test(cameraStart.trim()) || !ROOM_RE.test(cameraEnd.trim())) {
      return 'Camerele trebuie să fie numere de maxim 3 cifre.';
    }
    if (Number(cameraStart) > Number(cameraEnd)) return 'Prima cameră trebuie să fie mai mică decât ultima.';
    return null;
  });
  if (roomErrors.some(Boolean)) errors.camere = roomErrors;
  else if (ROOM_RE.test(v.room.trim())) {
    const room = Number(v.room);
    const inside = v.camere.some((c) => room >= Number(c.cameraStart) && room <= Number(c.cameraEnd));
    if (!inside) errors.room = 'Camera ta trebuie să fie într-unul din intervalele căminului.';
  }

  if (v.documents.length === 0) errors.documents = 'Adaugă cel puțin un document al căminului.';

  return errors;
};

/**
 * @returns {import('react').JSX.Element}
 */
const CreateCaminPage = () => {
  const { login } = useSession();
  const navigate = useNavigate();

  const [values, setValues] = useState(INITIAL);
  const [showErrors, setShowErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const errors = validate(values);
  const visible = showErrors ? errors : {};

/** Handler `onChange` pentru un câmp simplu (la checkbox citim `checked`). */
  const handleChange = (key) => (e) => {
    setFormError(null);
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues((v) => ({ ...v, [key]: value }));
  };

/** Modifică începutul sau sfârșitul unui interval de camere (rândul `index`). */
  const handleRoomChange = (index, key) => (e) => {
    setFormError(null);
    const value = e.target.value;
    setValues((v) => ({
      ...v,
      camere: v.camere.map((c, i) => (i === index ? { ...c, [key]: value } : c)),
    }));
  };

/** Adaugă un rând gol de interval de camere. */
  const addRange = () =>
    setValues((v) => ({ ...v, camere: [...v.camere, { cameraStart: '', cameraEnd: '' }] }));

/** Șterge rândul de interval `index`. */
  const removeRange = (index) =>
    setValues((v) => ({ ...v, camere: v.camere.filter((_, i) => i !== index) }));

  const [docError, setDocError] = useState(null);

/**
   * Adaugă fișierele alese; le ignoră pe cele goale sau prea mari. `e.target.value = ''` golește input-ul,
   * ca același fișier să poată fi ales din nou.
   */
  const addDocuments = (e) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (picked.length === 0) return;
    setFormError(null);
    const tooBig = picked.filter((file) => file.size === 0 || file.size > DOC_MAX_BYTES);
    setDocError(
      tooBig.length > 0
        ? `Fișiere ignorate (goale sau peste ${formatSize(DOC_MAX_BYTES)}): ${tooBig.map((f) => f.name).join(', ')}`
        : null
    );
    const accepted = picked
      .filter((file) => !tooBig.includes(file))
      .map((file) => ({
        file,
        key: crypto.randomUUID(),
      }));
    setValues((v) => ({ ...v, documents: [...v.documents, ...accepted] }));
  };

/** Scoate un document din listă, după cheia lui. */
  const removeDocument = (key) =>
    setValues((v) => ({
      ...v,
      documents: v.documents.filter((d) => d.key !== key),
    }));

/** Validează, creează căminul și face login cu contul adminului. */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }

    const profile = cleanProfile(values);
    const email = profile.email.toLowerCase();

    setSubmitting(true);
    setFormError(null);
    try {
      await caminApi.create({
        caminName: values.caminName,
        caminEmail: values.caminEmail.trim().toLowerCase(),
        caminPassword: values.caminPassword,
        intervaleMax: toInt(values.intervaleMax),
        nrMasini: toInt(values.nrMasini),
        nrUscatoare: toInt(values.nrUscatoare),
        program: { startTime: `${values.startTime}:00`, endTime: `${values.endTime}:00` },
        nrMaxZile: toInt(values.nrMaxZile),
        nrLocCamera: toInt(values.nrLocCamera),
        camere: values.camere.map((c) => ({
          cameraStart: c.cameraStart.trim(),
          cameraEnd: c.cameraEnd.trim(),
        })),
        admin: {
          email,
          numeComplet: joinName(profile.lastName, profile.firstName),
          camera: profile.room,
          numarTelefon: profile.phone,
          password: values.password,
          accepted: values.accepted,
          camin: values.caminName,
        },
      }, values.documents.map((d) => d.file));
      await login(email, values.password);
      navigate('/', { replace: true });
    } catch (err) {
      logError('camin:create', err);
      setFormError(userMessage(err));
      setSubmitting(false);
    }
  };

/** Desenează un câmp numeric al setărilor (ca să nu repetăm același JSX de 5 ori). */
  const numberField = (key, label, hint) => (
    <FormField
      label={label}
      type="number"
      inputMode="numeric"
      min="0"
      value={values[key]}
      onChange={handleChange(key)}
      disabled={submitting}
      error={visible[key]}
      hint={hint}
    />
  );

  return (
    <AuthLayout
      subtitle="Înregistrează un cămin nou"
      footer={<>Căminul are deja cont? <Link to="/login">Intră în cont</Link></>}
    >
      <form className="auth-page__card create-camin" onSubmit={handleSubmit} noValidate>
        <h2 className="create-camin__section">Administratorul căminului</h2>

        {PROFILE_FIELDS.map((field) => (
          <FormField
            key={field.key}
            label={field.label}
            type={field.type}
            autoComplete={field.autoComplete}
            inputMode={field.inputMode}
            value={values[field.key]}
            onChange={handleChange(field.key)}
            disabled={submitting}
            error={visible[field.key]}
          />
        ))}

        <FormField
          label="Parolă"
          type="password"
          autoComplete="new-password"
          value={values.password}
          onChange={handleChange('password')}
          disabled={submitting}
          error={visible.password}
          hint={`Cel puțin ${PASSWORD_MIN_LENGTH} caractere.`}
        />
        <FormField
          label="Confirmă parola"
          type="password"
          autoComplete="new-password"
          value={values.passwordConfirm}
          onChange={handleChange('passwordConfirm')}
          disabled={submitting}
          error={visible.passwordConfirm}
        />

        <h2 className="create-camin__section">Căminul</h2>

        <div className="form-field">
          <label htmlFor="create-camin-name" className="form-field__label">Cămin</label>
          <select
            id="create-camin-name"
            className={`form-field__input ${visible.caminName ? 'form-field__input--invalid' : ''}`}
            value={values.caminName}
            onChange={handleChange('caminName')}
            disabled={submitting}
          >
            <option value="">Alege căminul</option>
            {CAMINE.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          {visible.caminName && <p className="form-field__error">{visible.caminName}</p>}
        </div>

        <FormField
          label="Emailul căminului"
          type="email"
          autoComplete="off"
          value={values.caminEmail}
          onChange={handleChange('caminEmail')}
          disabled={submitting}
          error={visible.caminEmail}
          hint={GMAIL_LIMIT_HINT}
        />
        <FormField
          label="Parola emailului căminului"
          type="password"
          autoComplete="off"
          value={values.caminPassword}
          onChange={handleChange('caminPassword')}
          disabled={submitting}
          error={visible.caminPassword}
        />

        <div className="create-camin__row">
          <FormField
            label="Deschidere"
            type="time"
            step="1800"
            value={values.startTime}
            onChange={handleChange('startTime')}
            disabled={submitting}
            error={visible.startTime}
          />
          <FormField
            label="Închidere"
            type="time"
            step="1800"
            value={values.endTime}
            onChange={handleChange('endTime')}
            disabled={submitting}
            error={visible.endTime}
          />
        </div>

        <div className="create-camin__row">
          {numberField('nrMasini', 'Mașini de spălat')}
          {numberField('nrUscatoare', 'Uscătoare')}
        </div>

        {numberField('intervaleMax', 'Intervale maxime per rezervare', 'Un interval are 30 de minute.')}
        {numberField('nrMaxZile', 'Zile în avans pentru rezervări')}
        {numberField('nrLocCamera', 'Locuri într-o cameră')}

        <div className="create-camin__rooms">
          <p className="form-field__label">Intervale de camere</p>
          {values.camere.map((range, index) => (
            <div key={index} className="create-camin__range">
              <div className="create-camin__row">
                <FormField
                  label="De la"
                  inputMode="numeric"
                  value={range.cameraStart}
                  onChange={handleRoomChange(index, 'cameraStart')}
                  disabled={submitting}
                />
                <FormField
                  label="Până la"
                  inputMode="numeric"
                  value={range.cameraEnd}
                  onChange={handleRoomChange(index, 'cameraEnd')}
                  disabled={submitting}
                />
                {values.camere.length > 1 && (
                  <button
                    type="button"
                    className="create-camin__remove"
                    onClick={() => removeRange(index)}
                    disabled={submitting}
                    aria-label="Șterge intervalul"
                  >
                    ×
                  </button>
                )}
              </div>
              {visible.camere?.[index] && (
                <p className="form-field__error">{visible.camere[index]}</p>
              )}
            </div>
          ))}
          <button
            type="button"
            className="auth-page__secondary"
            onClick={addRange}
            disabled={submitting}
          >
            Adaugă interval
          </button>
        </div>

        <div className="create-camin__docs">
          <p className="form-field__label">Documentele căminului</p>
          {values.documents.length > 0 && (
            <ul className="create-camin__doc-list">
              {values.documents.map(({ file, key }) => (
                <li key={key} className="create-camin__doc">
                  <span className="create-camin__doc-name" title={file.name}>{file.name}</span>
                  <span className="create-camin__doc-size">{formatSize(file.size)}</span>
                  <button
                    type="button"
                    className="create-camin__remove create-camin__remove--small"
                    onClick={() => removeDocument(key)}
                    disabled={submitting}
                    aria-label={`Șterge ${file.name}`}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
          <label className={`auth-page__secondary create-camin__upload ${submitting ? 'create-camin__upload--disabled' : ''}`}>
            Adaugă documente
            <input
              type="file"
              multiple
              accept={DOC_ACCEPT}
              onChange={addDocuments}
              disabled={submitting}
            />
          </label>
          <p className="form-field__hint">PDF, Word sau imagini, maxim {formatSize(DOC_MAX_BYTES)} fiecare.</p>
          {docError && <p className="form-field__error">{docError}</p>}
          {visible.documents && <p className="form-field__error">{visible.documents}</p>}
        </div>

        <label className="auth-page__check">
          <input
            type="checkbox"
            checked={values.accepted}
            onChange={handleChange('accepted')}
            disabled={submitting}
          />
          <span>Accept regulamentul spălătoriei și răspund de administrarea căminului.</span>
        </label>
        {visible.accepted && <p className="form-field__error">{visible.accepted}</p>}

        {formError && (
          <p role="alert" className="auth-page__error">
            {formError}
          </p>
        )}

        <button type="submit" className="auth-page__submit" disabled={submitting}>
          {submitting ? 'Se încarcă...' : 'Creează căminul'}
        </button>
      </form>
    </AuthLayout>
  );
};

export default CreateCaminPage;
