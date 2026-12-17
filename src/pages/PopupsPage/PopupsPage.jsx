/**
 * @fileoverview Pagina „Pop-up-uri” (`/popups`): programezi ce pop-up văd studenții, în ce perioadă și la a
 * câta rezervare.
 *
 * DOUĂ FELURI DE A CREA UN POP-UP
 * - „Din șablon”: alegi o componentă React din `popups/registry.js`. La salvare e transformată în HTML
 *   (`renderToStaticMarkup`) și trimisă la server.
 * - „Cod propriu”: scrii sau lipești direct codul pop-up-ului într-o casetă de text. E folosit mai ales de
 *   super adminul acordat (`GIVEN_SUPER_ADMIN`) ca să propună un pop-up.
 *
 * DRUMUL UNUI POP-UP PROPUS DE UN SUPER ADMIN ACORDAT
 * 1. El îl creează cu „Cod propriu”. Serverul îl salvează oprit (`active = false`), deci studenții nu-l văd.
 * 2. Super adminul vede codul în listă („Vezi codul” → „Copiază”), face din el o componentă în
 *    `popups/templates`, o adaugă în `popups/registry.js` și dă push.
 * 3. Super adminul apasă „Activează” pe rândul pop-up-ului, alege șablonul nou din listă și confirmă.
 *    Pop-up-ul primește HTML-ul generat din componentă și devine activ.
 *
 * CE FACE SERVERUL CU UN POP-UP ACTIV
 * După fiecare rezervare, aplicația studenților întreabă `/popup/next`. Serverul caută pop-up-ul a cărui
 * perioadă cuprinde ziua de azi și, la fiecare a N-a rezervare a studentului, îi trimite HTML-ul.
 *
 * DE CE PERIOADE CARE NU SE SUPRAPUN
 * Ca să știm sigur ce pop-up apare într-o zi, serverul nu lasă două pop-up-uri să aibă vreo zi în comun,
 * nici măcar unul oprit. Dacă încerci, primești „Există deja un pop-up în perioada aleasă”.
 *
 * CINE CE POATE
 * - super adminul: creează, editează orice pop-up, îl activează / oprește și îl șterge;
 * - super adminul acordat: creează, editează și șterge pop-up-urile lui; nu vede „Activează” și „Oprește”.
 *   Serverul verifică și el dreptul de ștergere după proprietarul pop-up-ului.
 *
 * DE CE „VEZI CODUL” ȘI NU PREVIZUALIZARE PENTRU POP-UP-URILE DIN LISTĂ
 * Codul din listă vine de pe server și poate fi scris de altcineva; dacă l-am afișa ca HTML, ar putea rula
 * cod în panoul tău (vezi `components/CodePreview`). Previzualizarea adevărată e doar pentru șabloanele din
 * proiect.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { FiCode, FiEdit2, FiEye, FiPause, FiPlay, FiTrash2, FiUsers } from 'react-icons/fi';
import { POPUPS, getPopup, renderPopupHtml } from '@/popups/registry';
import PopupPreview from '@/components/PopupPreview/PopupPreview';
import PopupHtmlPreview from '@/components/PopupHtmlPreview/PopupHtmlPreview';
import CodePreview from '@/components/CodePreview/CodePreview';
import { fromServerDate, popupConfigApi, toServerDate } from '@/api/popupConfigApi';
import { caminApi } from '@/api/caminApi';
import { isFullSuperAdmin } from '@/api/authApi';
import { LIVE_EVENTS } from '@/api/live';
import { useSession } from '@/context/SessionProvider';

/** Lungimea maximă a codului acceptată de server (`@Size(max = 20000)`). */
const MAX_CODE = 20000;

/**
 * O dată ca text `aaaa-ll-zz`, formatul cerut de `<input type="date">`.
 *
 * @param {Date} d
 * @returns {string}
 */
const toIso = (d) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/**
 * Ziua de azi pentru `<input type="date">`, după ora locală.
 * (`toISOString()` ar folosi ora UTC și, noaptea, ar da ziua de ieri.)
 *
 * @returns {string}
 */
const todayIso = () => toIso(new Date());

/**
 * Valorile formularului când creezi un pop-up nou.
 * `source` spune de unde vine codul: `template` (șablon din proiect) sau `code` (scris în casetă).
 *
 * @param {boolean} full `true` pentru super admin: pornește pe șablon; super adminul acordat pornește pe cod.
 */
const emptyForm = (full) => ({
  id: null,
  source: full ? 'template' : 'code',
  templateId: POPUPS[0]?.id ?? '',
  titlu: '',
  code: '',
  dateStart: todayIso(),
  dateEnd: todayIso(),
  everyN: 4,
  camine: [],
});

/**
 * Valorile formularului când editezi un pop-up existent. Codul salvat apare în casetă, ca „Cod propriu”.
 *
 * @param {object} popup Pop-up-ul de la server.
 * @returns {ReturnType<typeof emptyForm>}
 */
const formFrom = (popup) => ({
  id: popup.id,
  source: 'code',
  templateId: POPUPS[0]?.id ?? '',
  titlu: popup.titlu ?? '',
  code: popup.html ?? '',
  dateStart: popup.interval?.dateStart ? toIso(fromServerDate(popup.interval.dateStart)) : todayIso(),
  dateEnd: popup.interval?.dateEnd ? toIso(fromServerDate(popup.interval.dateEnd)) : todayIso(),
  everyN: popup.everyN,
  camine: Array.isArray(popup.camine) ? [...popup.camine] : [],
});

/**
 * Unde se află perioada unui pop-up față de ziua de azi.
 *
 * @param {{ dateStart: string, dateEnd: string } | null | undefined} interval Datele în formatul serverului.
 * @returns {'acum' | 'urmează' | 'expirat' | 'fără perioadă'}
 */
const phaseOf = (interval) => {
  if (!interval?.dateStart || !interval?.dateEnd) return 'fără perioadă';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (fromServerDate(interval.dateEnd) < today) return 'expirat';
  if (fromServerDate(interval.dateStart) > today) return 'urmează';
  return 'acum';
};

/** Clasa CSS a etichetei pentru fiecare fază. */
const PHASE_CLASS = { acum: 'now', urmează: 'next', expirat: 'past', 'fără perioadă': 'past' };

/**
 * @param {{ dateStart: string } | null | undefined} interval
 * @returns {number} Momentul de început, pentru sortare (pop-up-urile fără perioadă ajung primele).
 */
const startTime = (interval) => (interval?.dateStart ? fromServerDate(interval.dateStart).getTime() : 0);

/**
 * Câmpurile pe care le cere serverul la orice modificare a unui pop-up existent (le trimitem mereu, pentru că
 * serverul validează `html` și `interval` ca obligatorii).
 *
 * @param {object} popup Pop-up-ul de la server.
 * @returns {{ id: number, titlu: string, html: string, everyN: number, interval: object }}
 */
const baseOf = (popup) => ({
  id: popup.id,
  titlu: popup.titlu,
  html: popup.html,
  everyN: popup.everyN,
  interval: popup.interval,
  camine: Array.isArray(popup.camine) ? popup.camine : [],
});

/**
 * @returns {import('react').JSX.Element}
 */
const PopupsPage = () => {
  const { user } = useSession();
  const full = isFullSuperAdmin(user);

  const [form, setForm] = useState(() => emptyForm(full));
  /** HTML-ul unui șablon din proiect, în fereastra de previzualizare (`null` = închisă). */
  const [preview, setPreview] = useState(null);
  /** Pop-up-ul de pe server deschis în preview-ul izolat (`null` = închis). */
  const [previewOf, setPreviewOf] = useState(null);
  /** Pop-up-ul al cărui cod îl vedem ca text (`null` = fereastra închisă). */
  const [codeOf, setCodeOf] = useState(null);
  /** Pop-up-urile de pe server. `null` = încă se încarcă. */
  const [popups, setPopups] = useState(null);
  const [allCamine, setAllCamine] = useState([]);
  const [saving, setSaving] = useState(false);
  /** Id-ul pop-up-ului la care așteptăm serverul (activare, oprire, ștergere). */
  const [busyId, setBusyId] = useState(null);
  /** Rândul deschis pentru activare și șablonul ales acolo: `{ id, templateId }`. */
  const [activating, setActivating] = useState(null);
  const [status, setStatus] = useState(null);
  const [listError, setListError] = useState(null);

  const editing = form.id !== null;

  /**
   * Schimbă un singur câmp din formular.
   *
   * @param {keyof ReturnType<typeof emptyForm>} field
   * @param {unknown} value
   */
  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  /**
   * @param {object} popup
   * @returns {boolean} Poate userul logat să editeze sau să șteargă pop-up-ul? (super adminul: oricare; acordat: doar ale lui)
   */
  const canManage = (popup) => full || popup.addedBy?.email === user?.email;

  /** Cere din nou lista de la server (la deschidere și după orice modificare). */
  const loadPopups = useCallback(async () => {
    try {
      const list = await popupConfigApi.list();
      setPopups([...list].sort((a, b) => startTime(a.interval) - startTime(b.interval)));
      setListError(null);
    } catch (err) {
      setPopups([]);
      setListError(err.message);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(loadPopups);
    caminApi
      .names()
      .then(setAllCamine)
      .catch(() => setAllCamine([]));
    window.addEventListener(LIVE_EVENTS.POPUPS, loadPopups);
    window.addEventListener(LIVE_EVENTS.RECONNECTED, loadPopups);
    return () => {
      window.removeEventListener(LIVE_EVENTS.POPUPS, loadPopups);
      window.removeEventListener(LIVE_EVENTS.RECONNECTED, loadPopups);
    };
  }, [loadPopups]);

  const occupiedCamine = useMemo(() => {
    const map = new Map();
    if (!popups || !form.dateStart || !form.dateEnd || form.dateEnd < form.dateStart) return map;
    for (const p of popups) {
      if (p.id === form.id) continue;
      if (!p.interval?.dateStart || !p.interval?.dateEnd) continue;
      const pStart = toIso(fromServerDate(p.interval.dateStart));
      const pEnd = toIso(fromServerDate(p.interval.dateEnd));
      if (pStart <= form.dateEnd && pEnd >= form.dateStart) {
        for (const c of p.camine || []) {
          if (!map.has(c)) map.set(c, p.titlu || `Pop-up #${p.id}`);
        }
      }
    }
    return map;
  }, [popups, form.id, form.dateStart, form.dateEnd]);

  const availableCamine = useMemo(
    () => allCamine.filter((c) => !occupiedCamine.has(c)),
    [allCamine, occupiedCamine],
  );

  const selectedValidCamine = useMemo(
    () => form.camine.filter((c) => allCamine.includes(c) && !occupiedCamine.has(c)),
    [form.camine, allCamine, occupiedCamine],
  );

  const toggleCamin = (camin) => {
    if (occupiedCamine.has(camin)) return;
    setForm((prev) => {
      const exists = prev.camine.includes(camin);
      return {
        ...prev,
        camine: exists ? prev.camine.filter((c) => c !== camin) : [...prev.camine, camin],
      };
    });
  };

  const selectAllAvailableCamine = () => {
    setForm((prev) => ({ ...prev, camine: [...availableCamine] }));
  };

  const clearSelectedCamine = () => {
    setForm((prev) => ({ ...prev, camine: [] }));
  };

  /** Închid ferestrele (aceleași funcții între randări, pentru efectele din ferestre). */
  const closePreview = useCallback(() => setPreview(null), []);
  const closeHtmlPreview = useCallback(() => setPreviewOf(null), []);
  const closeCode = useCallback(() => setCodeOf(null), []);

  /**
   * Umple formularul cu un pop-up existent și urcă la el.
   *
   * @param {object} popup
   */
  const startEdit = (popup) => {
    setForm(formFrom(popup));
    setStatus(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /** Renunță la editare și golește formularul. */
  const cancelEdit = () => {
    setForm(emptyForm(full));
    setStatus(null);
  };

  /**
   * Validează formularul și salvează: creează un pop-up nou sau îl modifică pe cel editat.
   *
   * @param {import('react').FormEvent} e
   */
  const save = async (e) => {
    e.preventDefault();
    const n = Number(form.everyN);
    const fromTemplate = form.source === 'template';
    const html = fromTemplate ? renderPopupHtml(form.templateId) : form.code.trim();
    const titlu = fromTemplate ? (getPopup(form.templateId)?.title ?? form.templateId) : form.titlu.trim();

    if (!html) {
      setStatus({ type: 'error', text: fromTemplate ? 'Alege un șablon.' : 'Scrie codul pop-up-ului.' });
      return;
    }
    if (html.length > MAX_CODE) {
      setStatus({ type: 'error', text: `Codul are ${html.length} caractere; maximul e ${MAX_CODE}.` });
      return;
    }
    if (!titlu) {
      setStatus({ type: 'error', text: 'Dă-i un titlu pop-up-ului.' });
      return;
    }
    if (!form.dateStart || !form.dateEnd) {
      setStatus({ type: 'error', text: 'Alege perioada.' });
      return;
    }
    /* datele `aaaa-ll-zz` se pot compara direct ca text: ordinea alfabetică e și ordinea calendaristică */
    if (form.dateEnd < form.dateStart) {
      setStatus({ type: 'error', text: 'Data de final e înaintea datei de început.' });
      return;
    }
    if (!Number.isInteger(n) || n < 1 || n > 1000) {
      setStatus({ type: 'error', text: 'Numărul trebuie să fie între 1 și 1000.' });
      return;
    }
    if (selectedValidCamine.length === 0) {
      setStatus({ type: 'error', text: 'Selectează cel puțin un cămin disponibil în perioada aleasă.' });
      return;
    }

    const body = {
      titlu,
      html,
      everyN: n,
      interval: { dateStart: toServerDate(form.dateStart), dateEnd: toServerDate(form.dateEnd) },
      camine: selectedValidCamine,
    };
    setSaving(true);
    setStatus(null);
    try {
      const saved = editing ? await popupConfigApi.update({ id: form.id, ...body }) : await popupConfigApi.create(body);
      const what = editing ? 'Modificat' : 'Adăugat';
      setStatus({
        type: 'ok',
        text: saved?.active
          ? `${what}: activ, apare la fiecare a ${n}-a programare în perioada aleasă.`
          : `${what}, oprit. Super adminul îl activează după ce face componenta.`,
      });
      setForm(emptyForm(full));
      await loadPopups();
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  /**
   * Activează un pop-up (doar super adminul). Dacă a ales un șablon, codul pop-up-ului devine HTML-ul
   * șablonului; altfel rămâne codul salvat.
   *
   * @param {object} popup
   * @param {string} templateId Id din `registry.js` sau `''` pentru „păstrează codul actual”.
   */
  const activate = async (popup, templateId) => {
    setBusyId(popup.id);
    setListError(null);
    try {
      const template = templateId ? getPopup(templateId) : null;
      await popupConfigApi.update({
        ...baseOf(popup),
        ...(template ? { html: renderPopupHtml(templateId), titlu: template.title } : {}),
        active: true,
      });
      setActivating(null);
      await loadPopups();
    } catch (err) {
      setListError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  /**
   * Oprește un pop-up activ (doar super adminul).
   *
   * @param {object} popup
   */
  const deactivate = async (popup) => {
    setBusyId(popup.id);
    setListError(null);
    try {
      await popupConfigApi.update({ ...baseOf(popup), active: false });
      await loadPopups();
    } catch (err) {
      setListError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  /**
   * Șterge un pop-up, după confirmare (super adminul sau autorul lui).
   *
   * @param {{ id: number, titlu?: string }} popup
   */
  const remove = async (popup) => {
    if (!window.confirm(`Ștergi pop-up-ul „${popup.titlu ?? popup.id}”?`)) return;
    setBusyId(popup.id);
    setListError(null);
    try {
      await popupConfigApi.remove(popup.id);
      if (form.id === popup.id) setForm(emptyForm(full));
      await loadPopups();
    } catch (err) {
      setListError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const busy = saving || popups === null;

  return (
    <section>
      <div className="sa-page-head">
        <h2 className="sa-page-title">Pop-up-uri</h2>
        <p className="sa-page-sub">
          {full
            ? 'Programează ce pop-up văd studenții, pe ce cămine, în ce perioadă și la a câta programare. Două pop-up-uri se pot suprapune doar pe cămine diferite.'
            : 'Propune un pop-up: scrie codul, alege perioada și căminele disponibile. Pornește oprit; super adminul îl transformă în componentă și îl activează.'}
        </p>
      </div>

      <form className="sa-card sa-popup-form" onSubmit={save} data-tutorial="superadmin-popup-editor">
        {editing && (
          <p className="sa-editing" role="status">
            Editezi un pop-up existent. Codul lui e în caseta de mai jos.
          </p>
        )}

        <div className="sa-segmented" role="radiogroup" aria-label="De unde vine codul">
          <label className={`sa-segmented__option ${form.source === 'template' ? 'sa-segmented__option--active' : ''}`}>
            <input
              type="radio"
              name="source"
              value="template"
              checked={form.source === 'template'}
              onChange={() => setField('source', 'template')}
              disabled={busy}
            />
            Din șablon
          </label>
          <label className={`sa-segmented__option ${form.source === 'code' ? 'sa-segmented__option--active' : ''}`}>
            <input
              type="radio"
              name="source"
              value="code"
              checked={form.source === 'code'}
              onChange={() => setField('source', 'code')}
              disabled={busy}
            />
            Cod propriu
          </label>
        </div>

        {form.source === 'template' ? (
          <fieldset className="sa-popup-list" disabled={busy}>
            <legend className="sa-field__label">Șablon</legend>
            {POPUPS.map((p) => (
              <label key={p.id} className={`sa-popup-item ${form.templateId === p.id ? 'sa-popup-item--active' : ''}`}>
                <input
                  type="radio"
                  name="template"
                  value={p.id}
                  checked={form.templateId === p.id}
                  onChange={() => setField('templateId', p.id)}
                />
                <span className="sa-popup-item__title">{p.title}</span>
                <span className="sa-muted sa-popup-item__id">{p.id}</span>
                <button
                  type="button"
                  className="sa-btn sa-btn--ghost sa-btn--small"
                  onClick={() => setPreview(renderPopupHtml(p.id))}
                >
                  <FiEye size={14} aria-hidden="true" /> Previzualizare
                </button>
              </label>
            ))}
          </fieldset>
        ) : (
          <>
            <label className="sa-field">
              <span className="sa-field__label">Titlu</span>
              <input
                className="sa-input"
                type="text"
                maxLength={200}
                value={form.titlu}
                onChange={(e) => setField('titlu', e.target.value)}
                disabled={busy}
                placeholder="ex. Concurs de Crăciun"
              />
            </label>
            <label className="sa-field">
              <span className="sa-field__label">Codul pop-up-ului</span>
              <textarea
                className="sa-input sa-textarea"
                rows={12}
                spellCheck={false}
                value={form.code}
                onChange={(e) => setField('code', e.target.value)}
                disabled={busy}
                placeholder={'<div style="text-align:center">\n  <h2>Titlu</h2>\n  <p>Text</p>\n</div>'}
              />
              <span className="sa-muted sa-hint">
                {form.code.length}/{MAX_CODE} caractere. Stiluri doar inline (`style="..."`); fereastra are deja X de
                închidere, deci nu adăuga un buton „Închide”. Un buton care face ceva și apoi închide pop-up-ul (ex. un
                link) primește `data-popup-close=""`.
              </span>
            </label>
          </>
        )}

        <div className="sa-popup-row">
          <label className="sa-field">
            <span className="sa-field__label">De la</span>
            <input
              className="sa-input"
              type="date"
              value={form.dateStart}
              onChange={(e) => setField('dateStart', e.target.value)}
              disabled={busy}
            />
          </label>
          <label className="sa-field">
            <span className="sa-field__label">Până la (inclusiv)</span>
            <input
              className="sa-input"
              type="date"
              value={form.dateEnd}
              min={form.dateStart}
              onChange={(e) => setField('dateEnd', e.target.value)}
              disabled={busy}
            />
          </label>
          <label className="sa-field">
            <span className="sa-field__label">La fiecare a N-a programare</span>
            <input
              className="sa-input"
              type="number"
              min={1}
              max={1000}
              value={form.everyN}
              onChange={(e) => setField('everyN', e.target.value)}
              disabled={busy}
            />
          </label>
        </div>

        <fieldset className="sa-popup-camine" disabled={busy}>
          <div className="sa-popup-camine__head">
            <legend className="sa-field__label">
              Cămine ({selectedValidCamine.length}/{availableCamine.length} disponibile)
            </legend>
            <div className="sa-popup-camine__actions">
              <button
                type="button"
                className="sa-btn sa-btn--ghost sa-btn--small"
                onClick={selectAllAvailableCamine}
                disabled={busy || availableCamine.length === 0}
              >
                Toate disponibile
              </button>
              <button
                type="button"
                className="sa-btn sa-btn--ghost sa-btn--small"
                onClick={clearSelectedCamine}
                disabled={busy || selectedValidCamine.length === 0}
              >
                Deselectează
              </button>
            </div>
          </div>

          {allCamine.length === 0 ? (
            <p className="sa-muted sa-hint">Nu există cămine disponibile.</p>
          ) : (
            <div className="sa-popup-camine__grid">
              {allCamine.map((camin) => {
                const blockedBy = occupiedCamine.get(camin);
                const selected = !blockedBy && form.camine.includes(camin);
                return (
                  <button
                    key={camin}
                    type="button"
                    aria-pressed={selected}
                    disabled={busy || Boolean(blockedBy)}
                    title={blockedBy ? `Ocupat în perioada aleasă de „${blockedBy}”` : undefined}
                    onClick={() => toggleCamin(camin)}
                    className={`sa-camin-chip ${selected ? 'sa-camin-chip--selected' : ''} ${blockedBy ? 'sa-camin-chip--occupied' : ''}`}
                  >
                    {camin}
                  </button>
                );
              })}
            </div>
          )}

          {occupiedCamine.size > 0 && (
            <span className="sa-muted sa-hint">
              Căminele dezactivate au deja un pop-up în perioada aleasă și nu pot fi selectate.
            </span>
          )}
        </fieldset>

        {status && (
          <p className={status.type === 'error' ? 'sa-error' : 'sa-ok'} role="status">
            {status.text}
          </p>
        )}

        <div className="sa-actions">
          {editing && (
            <button type="button" className="sa-btn sa-btn--ghost" onClick={cancelEdit} disabled={saving}>
              Anulează
            </button>
          )}
          <button type="submit" className="sa-btn sa-btn--primary" disabled={busy}>
            {saving ? 'Se salvează...' : editing ? 'Salvează modificările' : 'Adaugă pop-up'}
          </button>
        </div>
      </form>

      <h3 className="sa-section-title" data-tutorial="superadmin-popup-list">
        Programate
      </h3>
      {listError && (
        <p className="sa-error" role="alert">
          {listError}
        </p>
      )}
      {popups === null && <p className="sa-muted">Se încarcă...</p>}
      {popups?.length === 0 && !listError && <p className="sa-muted">Niciun pop-up programat.</p>}
      {popups?.length > 0 && (
        <ul className="sa-rows">
          {popups.map((p) => {
            const phase = phaseOf(p.interval);
            const rowBusy = busyId === p.id;
            const rowCamine = Array.isArray(p.camine)
              ? [...p.camine].sort((a, b) => a.localeCompare(b, 'ro', { numeric: true }))
              : [];
            const showStats = typeof p.uniqueViewsCount === 'number';
            return (
              <li key={p.id} className={`sa-card sa-row ${form.id === p.id ? 'sa-row--selected' : ''}`}>
                <div className="sa-row__main">
                  <span className="sa-row__title">{p.titlu || `Pop-up #${p.id}`}</span>
                  <span className="sa-muted sa-row__meta">
                    {p.interval ? `${p.interval.dateStart} – ${p.interval.dateEnd}` : 'fără perioadă'}, la fiecare a{' '}
                    {p.everyN}-a programare
                    {p.addedBy?.numeComplet && `, adăugat de ${p.addedBy.numeComplet}`}
                  </span>
                  <span className="sa-muted sa-row__meta">
                    Cămine:{' '}
                    {rowCamine.length === 0
                      ? 'niciunul'
                      : allCamine.length > 0 && rowCamine.length === allCamine.length
                        ? 'toate'
                        : rowCamine.join(', ')}
                  </span>
                </div>
                {showStats && (
                  <span
                    className="sa-pill sa-pill--stats"
                    title={
                      typeof p.viewsCount === 'number'
                        ? `${p.uniqueViewsCount} persoane unice, ${p.viewsCount} afișări totale`
                        : undefined
                    }
                  >
                    <FiUsers size={12} aria-hidden="true" />
                    {p.uniqueViewsCount} {p.uniqueViewsCount === 1 ? 'persoană' : 'persoane'}
                    {typeof p.viewsCount === 'number' && p.viewsCount !== p.uniqueViewsCount
                      ? ` (${p.viewsCount} afișări)`
                      : ''}
                  </span>
                )}
                <span className={`sa-pill sa-pill--${PHASE_CLASS[phase]}`}>{phase}</span>
                <span className={`sa-badge ${p.active ? 'sa-badge--on' : 'sa-badge--off'}`}>
                  {p.active ? 'Activ' : 'Oprit'}
                </span>
                <button
                  type="button"
                  className="sa-btn sa-btn--ghost sa-btn--small"
                  onClick={() => setPreviewOf(p)}
                  disabled={!p.html}
                >
                  <FiEye size={14} aria-hidden="true" /> Previzualizare
                </button>
                <button
                  type="button"
                  className="sa-btn sa-btn--ghost sa-btn--small"
                  onClick={() => setCodeOf(p)}
                  disabled={!p.html}
                >
                  <FiCode size={14} aria-hidden="true" /> Vezi codul
                </button>
                {canManage(p) && (
                  <button
                    type="button"
                    className="sa-btn sa-btn--ghost sa-btn--small"
                    onClick={() => startEdit(p)}
                    disabled={saving || rowBusy}
                  >
                    <FiEdit2 size={14} aria-hidden="true" /> Editează
                  </button>
                )}
                {full && !p.active && (
                  <button
                    type="button"
                    className="sa-btn sa-btn--primary sa-btn--small"
                    onClick={() => setActivating(activating?.id === p.id ? null : { id: p.id, templateId: '' })}
                    disabled={rowBusy}
                  >
                    <FiPlay size={14} aria-hidden="true" /> Activează
                  </button>
                )}
                {full && p.active && (
                  <button
                    type="button"
                    className="sa-btn sa-btn--ghost sa-btn--small"
                    onClick={() => deactivate(p)}
                    disabled={rowBusy}
                  >
                    <FiPause size={14} aria-hidden="true" /> Oprește
                  </button>
                )}
                {canManage(p) && (
                  <button
                    type="button"
                    className="sa-btn sa-btn--danger sa-btn--small"
                    onClick={() => remove(p)}
                    disabled={rowBusy}
                  >
                    <FiTrash2 size={14} aria-hidden="true" /> Șterge
                  </button>
                )}

                {full && activating?.id === p.id && (
                  <div className="sa-activate">
                    <label className="sa-field">
                      <span className="sa-field__label">Cu ce cod îl activezi?</span>
                      <select
                        className="sa-input"
                        value={activating.templateId}
                        onChange={(e) => setActivating({ id: p.id, templateId: e.target.value })}
                        disabled={rowBusy}
                      >
                        <option value="">Păstrează codul actual</option>
                        {POPUPS.map((t) => (
                          <option key={t.id} value={t.id}>
                            Șablon: {t.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    {!activating.templateId && (
                      <p className="sa-warn">
                        Codul actual a fost scris în casetă, nu vine dintr-o componentă din proiect. Verifică-l cu „Vezi
                        codul” înainte.
                      </p>
                    )}
                    <div className="sa-actions">
                      {activating.templateId && (
                        <button
                          type="button"
                          className="sa-btn sa-btn--ghost sa-btn--small"
                          onClick={() => setPreview(renderPopupHtml(activating.templateId))}
                        >
                          <FiEye size={14} aria-hidden="true" /> Previzualizare șablon
                        </button>
                      )}
                      <button
                        type="button"
                        className="sa-btn sa-btn--ghost sa-btn--small"
                        onClick={() => setActivating(null)}
                        disabled={rowBusy}
                      >
                        Anulează
                      </button>
                      <button
                        type="button"
                        className="sa-btn sa-btn--primary sa-btn--small"
                        onClick={() => activate(p, activating.templateId)}
                        disabled={rowBusy}
                      >
                        {rowBusy ? 'Se activează...' : 'Confirmă activarea'}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {preview && <PopupPreview html={preview} onClose={closePreview} />}
      {previewOf && (
        <PopupHtmlPreview
          html={previewOf.html}
          title={previewOf.titlu || `Pop-up #${previewOf.id}`}
          onClose={closeHtmlPreview}
        />
      )}
      {codeOf && <CodePreview title={codeOf.titlu || `Pop-up #${codeOf.id}`} code={codeOf.html} onClose={closeCode} />}
    </section>
  );
};

export default PopupsPage;
