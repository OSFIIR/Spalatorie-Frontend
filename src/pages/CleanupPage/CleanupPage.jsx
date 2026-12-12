/**
 * @fileoverview Pagina „Curățare” (`/cleanup`): ștergerea automată, săptămânală, a datelor vechi.
 *
 * CE FACE CURĂȚAREA
 * O dată pe săptămână, în ziua și la ora alese, serverul șterge din toate căminele programările și
 * mentenanțele de dinainte de ziua curentă. Ziua de azi și viitorul nu sunt atinse niciodată.
 * Ce se pierde: istoricul din „Rezervările mele” și statisticile de ore folosite (rămâne doar săptămâna curentă).
 *
 * CE SE VEDE AICI
 * - comutatorul pornit/oprit, ziua și ora (se salvează cu „Salvează”);
 * - rezultatul ultimei rulări (când și câte rânduri a șters);
 * - „Rulează acum”, cu confirmare, pentru o curățare imediată (util la test).
 *
 * Valorile din formular sunt o copie locală (`draft`) a configurației de pe server; „Salvează” e activ doar
 * când draft-ul diferă de ce e salvat.
 */
import { useEffect, useState } from 'react';
import { FiPlay, FiTrash2 } from 'react-icons/fi';
import { cleanupApi } from '@/api/cleanupApi';
import ToggleSwitch from '@/components/ToggleSwitch/ToggleSwitch';

/** Zilele săptămânii: valoarea cerută de backend (`java.time.DayOfWeek`) și eticheta în română. */
const DAYS = [
  ['MONDAY', 'Luni'],
  ['TUESDAY', 'Marți'],
  ['WEDNESDAY', 'Miercuri'],
  ['THURSDAY', 'Joi'],
  ['FRIDAY', 'Vineri'],
  ['SATURDAY', 'Sâmbătă'],
  ['SUNDAY', 'Duminică'],
];

/** Orele 0–23, pentru lista de alegere. */
const HOURS = Array.from({ length: 24 }, (_, h) => h);

/**
 * @param {string | null | undefined} value Data-ora de la server (`2026-11-22T03:00:00`).
 * @returns {string} Ex. „duminică, 22 noiembrie 2026, 03:00” sau „niciodată”.
 */
const formatRun = (value) => {
  if (!value) return 'niciodată';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('ro-RO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * @param {object | null} config
 * @returns {{ enabled: boolean, dayOfWeek: string, hour: number }} Doar câmpurile editabile.
 */
const toDraft = (config) => ({
  enabled: Boolean(config?.enabled),
  dayOfWeek: config?.dayOfWeek ?? 'SUNDAY',
  hour: Number.isInteger(config?.hour) ? config.hour : 3,
});

/**
 * @returns {import('react').JSX.Element}
 */
export default function CleanupPage() {
  const [config, setConfig] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmRun, setConfirmRun] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    let cancelled = false;
    cleanupApi
      .get()
      .then((cfg) => {
        if (!cancelled) setConfig(cfg);
      })
      .catch((err) => {
        if (!cancelled) setStatus({ type: 'error', text: err.message });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const saved = toDraft(config);
  const form = draft ?? saved;
  const dirty = form.enabled !== saved.enabled || form.dayOfWeek !== saved.dayOfWeek || form.hour !== saved.hour;
  const dayLabel = DAYS.find(([value]) => value === form.dayOfWeek)?.[1] ?? form.dayOfWeek;

  /**
   * @param {Partial<ReturnType<typeof toDraft>>} patch
   */
  const update = (patch) => {
    setStatus(null);
    setDraft({ ...form, ...patch });
  };

  /** Salvează configurația. */
  const handleSave = async (e) => {
    e.preventDefault();
    if (!dirty || saving) return;
    setSaving(true);
    setStatus(null);
    try {
      const next = await cleanupApi.save(form);
      setConfig(next);
      setDraft(null);
      setStatus({
        type: 'ok',
        text: form.enabled
          ? `Salvat. Curățarea rulează în fiecare ${dayLabel.toLowerCase()} la ${String(form.hour).padStart(2, '0')}:00.`
          : 'Salvat. Curățarea automată e oprită.',
      });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  /** Rulează curățarea imediat (după confirmare). */
  const handleRunNow = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const next = await cleanupApi.runNow();
      setConfig(next);
      setStatus({
        type: 'ok',
        text: `Gata: ${next?.lastDeletedProgramari ?? 0} programări și ${next?.lastDeletedMentenante ?? 0} mentenanțe șterse.`,
      });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
      setConfirmRun(false);
    }
  };

  return (
    <section>
      <div className="sa-page-head">
        <h2 className="sa-page-title">Curățare date</h2>
        <p className="sa-page-sub">
          O dată pe săptămână se șterg automat, din toate căminele, programările și mentenanțele de dinainte de ziua
          curentă. Ziua de azi și viitorul nu sunt atinse.
        </p>
      </div>

      <form className="sa-card sa-cleanup" onSubmit={handleSave} data-tutorial="superadmin-cleanup-form">
        <div className="sa-cleanup__row">
          <span>
            <strong>Curățare automată</strong>
            <span className="sa-muted">{form.enabled ? 'Pornită' : 'Oprită'}</span>
          </span>
          <ToggleSwitch
            checked={form.enabled}
            onChange={() => update({ enabled: !form.enabled })}
            disabled={loading || saving}
            label={form.enabled ? 'Oprește curățarea automată' : 'Pornește curățarea automată'}
          />
        </div>

        <div className="sa-popup-row">
          <label className="sa-field">
            <span className="sa-field__label">Ziua</span>
            <select
              className="sa-input"
              value={form.dayOfWeek}
              onChange={(e) => update({ dayOfWeek: e.target.value })}
              disabled={loading || saving}
            >
              {DAYS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="sa-field">
            <span className="sa-field__label">Ora</span>
            <select
              className="sa-input"
              value={form.hour}
              onChange={(e) => update({ hour: Number(e.target.value) })}
              disabled={loading || saving}
            >
              {HOURS.map((h) => (
                <option key={h} value={h}>
                  {String(h).padStart(2, '0')}:00
                </option>
              ))}
            </select>
          </label>
        </div>

        <p className="sa-muted sa-cleanup__hint">
          Recomandat: noaptea, când nu rezervă nimeni. Dacă serverul e oprit la ora aleasă, curățarea rulează la prima
          oră după pornire. Se pierde istoricul din „Rezervările mele” și statisticile de ore.
        </p>

        <div className="sa-cleanup__last">
          <span className="sa-field__label">Ultima rulare</span>
          <span>{formatRun(config?.lastRunAt)}</span>
          {config?.lastRunAt && (
            <span className="sa-muted">
              {config.lastDeletedProgramari ?? 0} programări și {config.lastDeletedMentenante ?? 0} mentenanțe șterse
            </span>
          )}
        </div>

        {status && (
          <p className={status.type === 'error' ? 'sa-error' : 'sa-ok'} role="status">
            {status.text}
          </p>
        )}

        <div className="sa-actions sa-cleanup__actions">
          {confirmRun ? (
            <>
              <span className="sa-cleanup__confirm">Ștergi acum tot ce e dinainte de azi?</span>
              <button
                type="button"
                className="sa-btn sa-btn--ghost"
                onClick={() => setConfirmRun(false)}
                disabled={saving}
              >
                Renunță
              </button>
              <button type="button" className="sa-btn sa-btn--danger" onClick={handleRunNow} disabled={saving}>
                <FiTrash2 size={15} aria-hidden="true" /> Da, șterge
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="sa-btn sa-btn--ghost"
                onClick={() => setConfirmRun(true)}
                disabled={loading || saving}
              >
                <FiPlay size={15} aria-hidden="true" /> Rulează acum
              </button>
              <button type="submit" className="sa-btn sa-btn--primary" disabled={loading || saving || !dirty}>
                {saving ? 'Se salvează...' : 'Salvează'}
              </button>
            </>
          )}
        </div>
      </form>
    </section>
  );
}
