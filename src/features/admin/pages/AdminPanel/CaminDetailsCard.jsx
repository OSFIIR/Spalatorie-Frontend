import { useEffect, useState } from 'react';
import { caminApi } from '@/features/camin/caminApi';
import { userMessage } from '@/core/http/errors';
import { logError } from '@/core/logger';
import { EMAIL_RE } from '@/features/profile/profileModel';
import { GMAIL_LIMIT_HINT } from '@/core/config';
import FormField from '@/shared/components/FormField/FormField';
import './CaminDetailsCard.scss';

const ROOM_RE = /^\d{1,3}$/;
const DOC_ACCEPT = '.pdf,.doc,.docx,.png,.jpg,.jpeg';
const DOC_MAX_BYTES = 10 * 1024 * 1024;

const toForm = (camin) => ({
  caminEmail: camin?.caminEmail ?? '',
  caminPassword: '',
  nrLocCamera: String(camin?.nrLocCamera ?? ''),
  camere: (camin?.camere ?? []).map((c) => ({
    cameraStart: String(c.cameraStart ?? ''),
    cameraEnd: String(c.cameraEnd ?? ''),
  })),
  documenteSterse: [],
  fisiereNoi: [],
});

const sameRanges = (a, b) =>
  a.length === b.length &&
  a.every((r, i) => r.cameraStart.trim() === b[i].cameraStart && r.cameraEnd.trim() === b[i].cameraEnd);

const validate = (form, currentSeats, savedDocCount) => {
  const errors = {};
  if (!EMAIL_RE.test(form.caminEmail.trim())) errors.caminEmail = 'Adresa de email nu este validă.';
  if (form.caminPassword && form.caminPassword.length < 6) {
    errors.caminPassword = 'Parola trebuie să aibă cel puțin 6 caractere.';
  }
  const seats = Number(form.nrLocCamera);
  if (!/^\d+$/.test(form.nrLocCamera.trim()) || seats < 1) {
    errors.nrLocCamera = 'Numărul de locuri trebuie să fie cel puțin 1.';
  } else if (seats < currentSeats) {
    errors.nrLocCamera = `Numărul de locuri nu poate scădea sub ${currentSeats}.`;
  }
  if (form.camere.length === 0) {
    errors.camere = ['Căminul trebuie să aibă cel puțin un interval de camere.'];
  } else {
    const rangeErrors = form.camere.map(({ cameraStart, cameraEnd }) => {
      if (!ROOM_RE.test(cameraStart.trim()) || !ROOM_RE.test(cameraEnd.trim())) {
        return 'Camerele trebuie să fie numere de maxim 3 cifre.';
      }
      if (Number(cameraStart) > Number(cameraEnd)) return 'Prima cameră trebuie să fie mai mică decât ultima.';
      return null;
    });
    if (rangeErrors.some(Boolean)) errors.camere = rangeErrors;
  }
  if (savedDocCount - form.documenteSterse.length + form.fisiereNoi.length === 0) {
    errors.documents = 'Căminul trebuie să aibă cel puțin un document.';
  }
  return errors;
};

const formatSize = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round((bytes ?? 0) / 1024))} KB`;

const CaminDetailsCard = () => {
  const [camin, setCamin] = useState(null);
  const [draft, setDraft] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    const unsubscribe = caminApi.subscribe(
      (data) => setCamin(data),
      (error) => logError('admin:camin', error)
    );
    return () => unsubscribe();
  }, []);

  if (!camin) return null;

  const saved = toForm(camin);
  const form = draft ?? saved;
  const currentSeats = Number(camin.nrLocCamera) || 1;
  const savedDocs = Array.isArray(camin.documents) ? camin.documents : [];
  const errors = validate(form, currentSeats, savedDocs.length);
  const visible = showErrors ? errors : {};

  const changes = {};
  if (form.caminEmail.trim().toLowerCase() !== saved.caminEmail.toLowerCase()) {
    changes.caminEmail = form.caminEmail.trim().toLowerCase();
  }
  if (form.caminPassword) changes.caminPassword = form.caminPassword;
  if (form.nrLocCamera.trim() !== saved.nrLocCamera) changes.nrLocCamera = Number(form.nrLocCamera);
  if (!sameRanges(form.camere, saved.camere)) {
    changes.camere = form.camere.map((c) => ({
      cameraStart: c.cameraStart.trim(),
      cameraEnd: c.cameraEnd.trim(),
    }));
  }
  if (form.documenteSterse.length > 0) changes.documenteSterse = form.documenteSterse;
  const dirty = Object.keys(changes).length > 0 || form.fisiereNoi.length > 0;

  const toggleDelete = (id) =>
    update({
      documenteSterse: form.documenteSterse.includes(id)
        ? form.documenteSterse.filter((x) => x !== id)
        : [...form.documenteSterse, id],
    });

  const addFiles = (e) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = '';
    const ok = picked.filter((file) => file.size > 0 && file.size <= DOC_MAX_BYTES);
    if (ok.length < picked.length) {
      setStatus({ type: 'error', text: `Unele fișiere au fost ignorate (goale sau peste ${formatSize(DOC_MAX_BYTES)}).` });
    } else {
      setStatus(null);
    }
    if (ok.length === 0) return;
    setDraft({
      ...form,
      fisiereNoi: [...form.fisiereNoi, ...ok.map((file) => ({ key: crypto.randomUUID(), file }))],
    });
  };

  const update = (patch) => {
    setStatus(null);
    setDraft({ ...form, ...patch });
  };

  const updateRange = (index, key) => (e) =>
    update({ camere: form.camere.map((c, i) => (i === index ? { ...c, [key]: e.target.value } : c)) });

  const handleSave = async () => {
    if (!dirty || saving) return;
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    setStatus(null);
    try {
      await caminApi.update(changes, form.fisiereNoi.map((d) => d.file));
      setDraft(null);
      setShowErrors(false);
      setStatus({ type: 'ok', text: 'Datele căminului au fost salvate.' });
    } catch (err) {
      logError('admin:camin-update', err);
      setStatus({
        type: 'error',
        text: err?.code === 'NoPermission' && changes.camere
          ? 'Noile intervale lasă pe dinafară camere în care stau studenți, sau nu ai drepturi pe acest cămin.'
          : userMessage(err),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="admin-panel__card camin-details">
      <h3 className="admin-panel__card-title">Datele căminului {camin.caminName}</h3>
      <p className="admin-panel__card-desc">
        Emailul căminului, locurile dintr-o cameră și camerele în care se pot înregistra studenții.
      </p>

      <FormField
        label="Emailul căminului"
        type="email"
        autoComplete="off"
        value={form.caminEmail}
        onChange={(e) => update({ caminEmail: e.target.value })}
        disabled={saving}
        error={visible.caminEmail}
        hint={GMAIL_LIMIT_HINT}
      />
      <FormField
        label="Parola emailului căminului"
        type="password"
        autoComplete="new-password"
        value={form.caminPassword}
        onChange={(e) => update({ caminPassword: e.target.value })}
        disabled={saving}
        error={visible.caminPassword}
        hint="Lasă gol ca să păstrezi parola actuală."
      />
      <FormField
        label="Locuri într-o cameră"
        type="number"
        inputMode="numeric"
        min={currentSeats}
        value={form.nrLocCamera}
        onChange={(e) => update({ nrLocCamera: e.target.value })}
        disabled={saving}
        error={visible.nrLocCamera}
        hint={`Poate doar să crească (acum ${currentSeats}).`}
      />

      <div className="camin-details__rooms">
        <p className="form-field__label">Intervale de camere</p>
        {form.camere.map((range, index) => (
          <div key={index} className="camin-details__range">
            <div className="camin-details__row">
              <FormField
                label="De la"
                inputMode="numeric"
                value={range.cameraStart}
                onChange={updateRange(index, 'cameraStart')}
                disabled={saving}
              />
              <FormField
                label="Până la"
                inputMode="numeric"
                value={range.cameraEnd}
                onChange={updateRange(index, 'cameraEnd')}
                disabled={saving}
              />
              <button
                type="button"
                className="camin-details__remove"
                onClick={() => update({ camere: form.camere.filter((_, i) => i !== index) })}
                disabled={saving || form.camere.length <= 1}
                aria-label="Șterge intervalul"
              >
                ×
              </button>
            </div>
            {visible.camere?.[index] && <p className="form-field__error">{visible.camere[index]}</p>}
          </div>
        ))}
        <button
          type="button"
          className="camin-details__add"
          onClick={() => update({ camere: [...form.camere, { cameraStart: '', cameraEnd: '' }] })}
          disabled={saving}
        >
          Adaugă interval
        </button>
      </div>

      <div className="camin-details__docs">
        <p className="form-field__label">Documente</p>
        {(savedDocs.length > 0 || form.fisiereNoi.length > 0) && (
          <ul className="camin-details__doc-list">
            {savedDocs.map((doc) => {
              const marked = form.documenteSterse.includes(doc.id);
              return (
                <li key={doc.id} className={`camin-details__doc ${marked ? 'camin-details__doc--deleted' : ''}`}>
                  <a
                    className="camin-details__doc-name"
                    href={caminApi.documentUrl(camin.caminName, doc.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={doc.originalFilename}
                  >
                    {doc.originalFilename}
                  </a>
                  <span className="camin-details__doc-size">{formatSize(doc.size)}</span>
                  <button
                    type="button"
                    className="camin-details__doc-btn"
                    onClick={() => toggleDelete(doc.id)}
                    disabled={saving}
                  >
                    {marked ? 'Păstrează' : 'Șterge'}
                  </button>
                </li>
              );
            })}
            {form.fisiereNoi.map(({ key, file }) => (
              <li key={key} className="camin-details__doc camin-details__doc--new">
                <span className="camin-details__doc-name" title={file.name}>{file.name}</span>
                <span className="camin-details__doc-size">{formatSize(file.size)}</span>
                <button
                  type="button"
                  className="camin-details__doc-btn"
                  onClick={() => update({ fisiereNoi: form.fisiereNoi.filter((d) => d.key !== key) })}
                  disabled={saving}
                >
                  Scoate
                </button>
              </li>
            ))}
          </ul>
        )}
        <label className={`camin-details__add camin-details__upload ${saving ? 'camin-details__upload--disabled' : ''}`}>
          Adaugă documente
          <input type="file" multiple accept={DOC_ACCEPT} onChange={addFiles} disabled={saving} />
        </label>
        <p className="form-field__hint">
          PDF, Word sau imagini, maxim {formatSize(DOC_MAX_BYTES)} fiecare. Modificările se aplică la salvare.
        </p>
        {visible.documents && <p className="form-field__error">{visible.documents}</p>}
      </div>

      {status && (
        <p role="status" className={`admin-panel__status admin-panel__status--${status.type}`}>
          {status.text}
        </p>
      )}

      <div className="camin-details__actions">
        <button
          type="button"
          className="admin-panel__btn-reset"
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
          type="button"
          className="admin-panel__btn-save"
          disabled={!dirty || saving}
          onClick={handleSave}
        >
          {saving ? 'Se salvează...' : 'Salvează datele căminului'}
        </button>
      </div>
    </section>
  );
};

export default CaminDetailsCard;
