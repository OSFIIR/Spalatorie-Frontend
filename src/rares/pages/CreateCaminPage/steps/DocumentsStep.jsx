/**
 * @fileoverview Pasul 5: documentele căminului (regulamentul spălătoriei și altele).
 *
 * Documentele apar studenților în meniul „Regulamente”. Căminul trebuie să aibă cel puțin unul.
 * Fișierele rămân în browser până la trimiterea finală; abia atunci pleacă la server.
 */
import { useState } from 'react';
import { FiFileText, FiUpload, FiX } from 'react-icons/fi';
import { DOC_ACCEPT, DOC_MAX_BYTES, formatSize, isPdfFile } from '../createCaminModel';
import { t } from '@rares/i18n/i18n';

/**
 * @param {{ form: import('./AdminStep').StepForm }} props
 */
export default function DocumentsStep({ form }) {
  const { values, errors, set, disabled } = form;
  const [skipped, setSkipped] = useState(null);

  /**
   * Adaugă fișierele alese; le ignoră pe cele goale sau prea mari. `e.target.value = ''` golește input-ul,
   * ca același fișier să poată fi ales din nou.
   *
   * @param {import('react').ChangeEvent<HTMLInputElement>} e
   */
  const addDocuments = (e) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (picked.length === 0) return;
    const bad = picked.filter((file) => !isPdfFile(file) || file.size === 0 || file.size > DOC_MAX_BYTES);
    setSkipped(
      bad.length > 0
        ? t('Ignorate (nu sunt PDF, sunt goale sau peste {size}): {files}', {
            size: formatSize(DOC_MAX_BYTES),
            files: bad.map((f) => f.name).join(', '),
          })
        : null,
    );
    const accepted = picked.filter((file) => !bad.includes(file)).map((file) => ({ file, key: crypto.randomUUID() }));
    set({ documents: [...values.documents, ...accepted] });
  };

  return (
    <>
      <p className="create-camin__lead">
        {t('Încarcă regulamentul spălătoriei și orice alt document util studenților. Le vor găsi în meniul')}
        <strong> {t('Regulamente')}</strong> {t('din aplicație și le poți schimba oricând din panoul de admin.')}
      </p>

      <label className={`create-camin__dropzone ${disabled ? 'create-camin__dropzone--disabled' : ''}`}>
        <FiUpload size={24} aria-hidden="true" />
        <span className="create-camin__dropzone-title">{t('Alege fișiere')}</span>
        <span className="create-camin__note">{t('Doar fișiere PDF, maxim {size} fiecare.', { size: formatSize(DOC_MAX_BYTES) })}</span>
        <input type="file" multiple accept={DOC_ACCEPT} onChange={addDocuments} disabled={disabled} />
      </label>

      {values.documents.length > 0 && (
        <ul className="create-camin__doc-list">
          {values.documents.map(({ file, key }) => (
            <li key={key} className="create-camin__doc">
              <FiFileText size={16} aria-hidden="true" />
              <span className="create-camin__doc-name" title={file.name}>
                {file.name}
              </span>
              <span className="create-camin__doc-size">{formatSize(file.size)}</span>
              <button
                type="button"
                className="create-camin__remove create-camin__remove--small"
                onClick={() => set({ documents: values.documents.filter((d) => d.key !== key) })}
                disabled={disabled}
                aria-label={t('Șterge {name}', { name: file.name })}
              >
                <FiX size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {skipped && <p className="form-field__error">{skipped}</p>}
      {errors.documents && <p className="form-field__error">{errors.documents}</p>}
    </>
  );
}
