/**
 * @fileoverview Cardul cu datele căminului din „Setări”, împărțit pe pagini prin `part`:
 * - `camin`: emailul și parola Gmail ale căminului;
 * - `rooms`: locurile pe cameră și intervalele de camere (camerele speciale au cardul lor, `SpecialRoomsCard`);
 * - `documents`: regulamentele (documentele) căminului.
 *
 * DE CE UN SINGUR CARD CU `part`, NU TREI CARDURI?
 * Toate trei editează același obiect (căminul) și se trimit prin aceeași cerere (`caminApi.update`).
 * Logica de draft, validare și salvare e una singură; `part` alege doar ce câmpuri se văd și ce erori
 * contează. Cum fiecare pagină modifică doar câmpurile ei, la salvare pleacă doar acelea.
 *
 * DRAFT
 * La fel ca în pagina de profil: `draft` e varianta editată, `null` = neatinsă. `changes` conține DOAR
 * câmpurile modificate, pentru că backendul aplică doar ce primește. Parola nu e trimisă niciodată înapoi
 * de server; câmpul gol înseamnă „păstrează parola actuală”.
 *
 * REGULI (verificate și de backend)
 * - locurile pe cameră pot doar să crească (altfel ar rămâne studenți „în plus” în camere);
 * - noile intervale nu pot lăsa pe dinafară camere în care stau deja studenți;
 * - căminul trebuie să rămână cu cel puțin un document.
 */
import { useState } from 'react';
import { caminApi } from '@rares/api/caminApi';
import { useCamin } from '@rares/hooks/useCamin';
import { userMessage } from '@rares/api/errors';
import { logError } from '@rares/utils/logger';
import { toast_error, toast_success, toast_warn } from '@rares/utils/Toasts';
import { EMAIL_RE } from '@rares/models/profileModel';
import { emailLimitHint, isUnsupportedEmail, unsupportedEmailMessage } from '@rares/models/emailAccount';
import { FiPlus, FiX } from 'react-icons/fi';
import FormField from '@rares/components/forms/FormField/FormField';
import { forgetRoomOptions } from '@rares/hooks/useRoomOptions';
import { roomsFromRanges } from '@rares/pages/CreateCaminPage/createCaminModel';
import './CaminDetailsCard.scss';
import { t } from '@rares/i18n/i18n';
import SaveError from '@rares/components/ui/SaveError/SaveError';

/** Camera: 1–3 cifre. */
const ROOM_RE = /^\d{1,3}$/;
/** Tipurile de fișiere acceptate. */
const DOC_ACCEPT = '.pdf,application/pdf';
const isPdfFile = (file) => Boolean(file) && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name));
/** 10 MB pe fișier. */
const DOC_MAX_BYTES = 10 * 1024 * 1024;

/**
 * Transformă căminul de la server în valorile formularului (numerele devin text pentru input-uri).
 *
 * @param {object} camin
 */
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

/**
 * @param {Array<{ cameraStart: string, cameraEnd: string }>} a Intervalele din formular.
 * @param {Array<{ cameraStart: string, cameraEnd: string }>} b Intervalele salvate.
 * @returns {boolean} Dacă sunt identice (deci nu trebuie trimise).
 */
const sameRanges = (a, b) =>
  a.length === b.length &&
  a.every((r, i) => r.cameraStart.trim() === b[i].cameraStart && r.cameraEnd.trim() === b[i].cameraEnd);

/**
 * @param {ReturnType<typeof toForm>} form
 * @param {number} currentSeats Locurile salvate acum (nu se poate scădea sub ele).
 * @param {number} savedDocCount Câte documente are căminul salvate.
 * @returns {Record<string, string | Array<string | null>>}
 */
const validate = (form, currentSeats, savedDocCount) => {
  const errors = {};
  if (!EMAIL_RE.test(form.caminEmail.trim())) errors.caminEmail = t('Adresa de email nu este validă.');
  else if (isUnsupportedEmail(form.caminEmail)) errors.caminEmail = unsupportedEmailMessage();
  if (form.caminPassword && form.caminPassword.length < 6) {
    errors.caminPassword = t('Parola trebuie să aibă cel puțin 6 caractere.');
  }
  const seats = Number(form.nrLocCamera);
  if (!/^\d+$/.test(form.nrLocCamera.trim()) || seats < 1) {
    errors.nrLocCamera = t('Numărul de locuri trebuie să fie cel puțin 1.');
  } else if (seats < currentSeats) {
    errors.nrLocCamera = t('Numărul de locuri nu poate scădea sub {seats}.', {
      seats: currentSeats,
    });
  }
  if (form.camere.length === 0) {
    errors.camere = [t('Căminul trebuie să aibă cel puțin un interval de camere.')];
  } else {
    const rangeErrors = form.camere.map(({ cameraStart, cameraEnd }) => {
      if (!ROOM_RE.test(cameraStart.trim()) || !ROOM_RE.test(cameraEnd.trim())) {
        return t('Camerele trebuie să fie numere de maxim 3 cifre.');
      }
      if (Number(cameraStart) > Number(cameraEnd)) return t('Prima cameră trebuie să fie mai mică decât ultima.');
      return null;
    });
    if (rangeErrors.some(Boolean)) errors.camere = rangeErrors;
  }
  if (savedDocCount - form.documenteSterse.length + form.fisiereNoi.length === 0) {
    errors.documents = t('Căminul trebuie să aibă cel puțin un document.');
  }
  return errors;
};

/**
 * @param {number} bytes
 * @returns {string}
 */
const formatSize = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round((bytes ?? 0) / 1024))} KB`;

/**
 * Câmpurile (cheile de eroare) din fiecare pagină. Pe o pagină arătăm și luăm în calcul doar erorile ei,
 * ca o problemă din altă pagină să nu blocheze salvarea.
 */
const PART_FIELDS = {
  camin: ['caminEmail', 'caminPassword'],
  rooms: ['nrLocCamera', 'camere'],
  documents: ['documents'],
};

/** Titlul, descrierea și mesajul de succes ale fiecărei pagini. */
const PART_TEXT = {
  camin: {
    title: 'Datele căminului {camin}',
    desc: 'Emailul de pe care pleacă emailurile căminului (confirmări, anulări, anunțuri).',
    saved: 'Datele căminului au fost salvate.',
  },
  rooms: {
    title: 'Camerele căminului {camin}',
    desc: 'Câți studenți încap într-o cameră și intervalele de camere în care se pot înregistra.',
    saved: 'Camerele au fost salvate.',
  },
  documents: {
    title: 'Regulamentele căminului {camin}',
    desc: 'Documentele pe care le văd studenții la „Regulamente”, de exemplu regulamentul spălătoriei.',
    saved: 'Regulamentele au fost salvate.',
  },
};

/**
 * @param {{ part: 'camin' | 'rooms' | 'documents' }} props Pagina din setări pe care o arată cardul.
 * @returns {import('react').JSX.Element | null}
 */
const CaminDetailsCard = ({ part }) => {
  const { camin } = useCamin();
  const [draft, setDraft] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  /** Mesajul „Nu s-a salvat” de lângă buton, după o salvare eșuată (`null` = nicio eroare). */
  const [saveError, setSaveError] = useState(null);

  if (!camin) return null;

  const saved = toForm(camin);
  const form = draft ?? saved;
  const currentSeats = Number(camin.nrLocCamera) || 1;
  const savedDocs = Array.isArray(camin.documents) ? camin.documents : [];
  const allErrors = validate(form, currentSeats, savedDocs.length);
  const errors = Object.fromEntries(Object.entries(allErrors).filter(([key]) => PART_FIELDS[part].includes(key)));
  const text = PART_TEXT[part];
  const visible = showErrors ? errors : {};
  /**
   * Toate camerele care rezultă din intervalele din formular (ex. `101–104` → 101, 102, 103, 104).
   * Se recalculează la fiecare tastă, deci adminul vede imediat dacă a greșit un interval.
   */
  const rooms = roomsFromRanges(form.camere);
  const seats = Number(form.nrLocCamera);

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

  /** Marchează / demarchează un document existent pentru ștergere (se șterge abia la „Salvează”). */
  const toggleDelete = (id) =>
    update({
      documenteSterse: form.documenteSterse.includes(id)
        ? form.documenteSterse.filter((x) => x !== id)
        : [...form.documenteSterse, id],
    });

  /** Adaugă fișiere noi în draft; le ignoră pe cele goale sau prea mari. */
  const addFiles = (e) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = '';
    const ok = picked.filter((file) => isPdfFile(file) && file.size > 0 && file.size <= DOC_MAX_BYTES);
    if (ok.length < picked.length) {
      toast_warn(
        t('Unele fișiere au fost ignorate (nu sunt PDF, sunt goale sau peste {size}).', {
          size: formatSize(DOC_MAX_BYTES),
        }),
      );
    }
    if (ok.length === 0) return;
    setDraft({
      ...form,
      fisiereNoi: [...form.fisiereNoi, ...ok.map((file) => ({ key: crypto.randomUUID(), file }))],
    });
  };

  /**
   * Aplică o modificare peste draft.
   *
   * @param {Partial<ReturnType<typeof toForm>>} patch
   */
  const update = (patch) => {
    setDraft({ ...form, ...patch });
  };

  /** Modifică un capăt al intervalului de camere `index`. */
  const updateRange = (index, key) => (e) =>
    update({
      camere: form.camere.map((c, i) => (i === index ? { ...c, [key]: e.target.value } : c)),
    });

  /** Trimite doar ce s-a schimbat, plus fișierele noi. */
  const handleSave = async () => {
    if (!dirty || saving) return;
    if (Object.keys(errors).length > 0) {
      setShowErrors(true);
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      await caminApi.update(
        changes,
        form.fisiereNoi.map((d) => d.file),
      );
      // Intervalele s-au putut schimba: lista de camere ținută minte pentru `RoomPicker` e veche.
      if (changes.camere) forgetRoomOptions(camin.caminName);
      setDraft(null);
      setShowErrors(false);
      toast_success(t(text.saved));
    } catch (err) {
      logError('admin:camin-update', err);
      const message =
        err?.code === 'NoPermission' && changes.camere
          ? t('Noile intervale lasă pe dinafară camere în care stau studenți, sau nu ai drepturi pe acest cămin.')
          : userMessage(err);
      toast_error(message);
      setSaveError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="admin-panel__card camin-details">
      <h3
        className="admin-panel__card-title"
        data-tutorial={
          part === 'camin'
            ? 'admin-email-settings'
            : part === 'rooms'
              ? 'admin-settings-rooms'
              : part === 'documents'
                ? 'admin-settings-regulations'
                : undefined
        }
      >
        {t(text.title, { camin: camin.caminName })}
      </h3>
      <p className="admin-panel__card-desc">{t(text.desc)}</p>

      {part === 'camin' && (
        <>
          <FormField
            label={t('Emailul căminului')}
            type="email"
            autoComplete="off"
            value={form.caminEmail}
            onChange={(e) => update({ caminEmail: e.target.value })}
            disabled={saving}
            error={visible.caminEmail}
            hint={emailLimitHint(form.caminEmail)}
          />
          <FormField
            label={t('Parola emailului căminului')}
            type="password"
            autoComplete="new-password"
            value={form.caminPassword}
            onChange={(e) => update({ caminPassword: e.target.value })}
            disabled={saving}
            error={visible.caminPassword}
            hint={t('Lasă gol ca să păstrezi parola actuală.')}
          />
        </>
      )}

      {part === 'rooms' && (
        <>
          <FormField
            label={t('Locuri într-o cameră')}
            type="number"
            inputMode="numeric"
            min={currentSeats}
            value={form.nrLocCamera}
            onChange={(e) => update({ nrLocCamera: e.target.value })}
            disabled={saving}
            error={visible.nrLocCamera}
            hint={t('Poate doar să crească (acum {seats}).', {
              seats: currentSeats,
            })}
          />

          <div className="camin-details__rooms">
            <p className="form-field__label">{t('Intervale de camere')}</p>
            {form.camere.map((range, index) => (
              <div key={index} className="camin-details__range">
                <div className="camin-details__row">
                  <FormField
                    label={t('De la')}
                    inputMode="numeric"
                    value={range.cameraStart}
                    onChange={updateRange(index, 'cameraStart')}
                    disabled={saving}
                  />
                  <span className="camin-details__dash" aria-hidden="true">
                    –
                  </span>
                  <FormField
                    label={t('Până la')}
                    inputMode="numeric"
                    value={range.cameraEnd}
                    onChange={updateRange(index, 'cameraEnd')}
                    disabled={saving}
                  />
                  <button
                    type="button"
                    className="camin-details__remove"
                    onClick={() =>
                      update({
                        camere: form.camere.filter((_, i) => i !== index),
                      })
                    }
                    disabled={saving || form.camere.length <= 1}
                    aria-label={t('Șterge intervalul')}
                  >
                    <FiX size={18} aria-hidden="true" />
                  </button>
                </div>
                {visible.camere?.[index] && <p className="form-field__error">{visible.camere[index]}</p>}
              </div>
            ))}
            <button
              type="button"
              className="camin-details__add"
              onClick={() =>
                update({
                  camere: [...form.camere, { cameraStart: '', cameraEnd: '' }],
                })
              }
              disabled={saving}
            >
              <FiPlus size={16} aria-hidden="true" /> {t('Adaugă interval')}
            </button>
          </div>

          <div className="camin-details__room-box">
            <div className="camin-details__rooms-head">
              <p className="form-field__label">{t('Camerele căminului')}</p>
              {rooms.length > 0 && (
                <span className="camin-details__rooms-count">
                  {rooms.length} {rooms.length === 1 ? t('cameră') : t('camere')}
                  {Number.isInteger(seats) && seats > 0 ? t(', {count} locuri', { count: rooms.length * seats }) : ''}
                </span>
              )}
            </div>
            {rooms.length === 0 ? (
              <p className="camin-details__rooms-empty">
                {t('Camerele apar aici pe măsură ce completezi intervalele.')}
              </p>
            ) : (
              <ul className="camin-details__room-list" aria-label={t('Lista camerelor')}>
                {rooms.map((room) => (
                  <li key={room} className="camin-details__room">
                    {room}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {part === 'documents' && (
        <div className="camin-details__docs">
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
                      {marked ? t('Păstrează') : t('Șterge')}
                    </button>
                  </li>
                );
              })}
              {form.fisiereNoi.map(({ key, file }) => (
                <li key={key} className="camin-details__doc camin-details__doc--new">
                  <span className="camin-details__doc-name" title={file.name}>
                    {file.name}
                  </span>
                  <span className="camin-details__doc-size">{formatSize(file.size)}</span>
                  <button
                    type="button"
                    className="camin-details__doc-btn"
                    onClick={() =>
                      update({
                        fisiereNoi: form.fisiereNoi.filter((d) => d.key !== key),
                      })
                    }
                    disabled={saving}
                  >
                    {t('Scoate')}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <label
            className={`camin-details__add camin-details__upload ${saving ? 'camin-details__upload--disabled' : ''}`}
          >
            {t('Adaugă documente')}
            <input type="file" multiple accept={DOC_ACCEPT} onChange={addFiles} disabled={saving} />
          </label>
          <p className="form-field__hint">
            {t('Doar fișiere PDF, maxim {size} fiecare. Modificările se aplică la salvare.', {
              size: formatSize(DOC_MAX_BYTES),
            })}
          </p>
          {visible.documents && <p className="form-field__error">{visible.documents}</p>}
        </div>
      )}

      <SaveError message={saveError} />

      <div className="camin-details__actions">
        <button
          type="button"
          className="admin-panel__btn-reset"
          disabled={!dirty || saving}
          onClick={() => {
            setDraft(null);
            setShowErrors(false);
          }}
        >
          {t('Renunță')}
        </button>
        <button type="button" className="admin-panel__btn-save" disabled={!dirty || saving} onClick={handleSave}>
          {saving ? t('Se salvează...') : t('Salvează')}
        </button>
      </div>
    </section>
  );
};

export default CaminDetailsCard;
