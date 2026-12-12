/**
 * @fileoverview Pagina „Cămine” (`/`): câte un card pentru fiecare cămin, actualizată live.
 *
 * FLUX
 * 1. La deschidere cerem lista numelor, apoi detaliile fiecărui cămin, în paralel. Fiecare card apare imediat
 *    cu „Se încarcă...” și se completează când îi vin datele.
 * 2. Ascultăm conexiunea live globală (`api/live.js`). Când cineva își înregistrează un cămin nou, sau când
 *    un cămin e modificat (de exemplu activat/dezactivat de alt super admin), serverul trimite căminul complet:
 *    dacă e nou, apare un card nou; dacă există, cardul lui se actualizează. Fără refresh și fără cereri în plus.
 * 3. Comutatorul activ/inactiv trimite noua stare la server; cardul se actualizează cu răspunsul serverului.
 * 4. Dacă conexiunea live a căzut și a revenit, reîncărcăm lista o dată, ca să prindem ce s-a ratat.
 * 5. Emailurile trimise azi (`api/emailUsageApi.js`) nu vin live: le cerem la deschidere și apoi o dată pe minut.
 *    Sus apare totalul pe toate căminele, iar fiecare card își arată cifrele.
 *
 * `mounted` (un `ref`) spune dacă pagina mai e pe ecran: răspunsurile care vin după ce ai plecat sunt ignorate.
 * Încărcarea inițială pornește cu `queueMicrotask`, adică imediat după efect, nu în timpul lui: React
 * recomandă ca un efect să nu schimbe state direct, ci doar din callback-uri (aici, după răspunsul serverului).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { caminApi } from '@/api/caminApi';
import { LIVE_EVENTS } from '@/api/live';
import { emailUsageApi } from '@/api/emailUsageApi';
import CaminCard from '@/components/CaminCard/CaminCard';
import DeleteCaminDialog from '@/components/DeleteCaminDialog/DeleteCaminDialog';
import { useSession } from '@/context/SessionProvider';

/**
 * Sortare naturală a numelor (P2 înainte de P10).
 *
 * @param {string[]} list
 * @returns {string[]}
 */
const sortNames = (list) => [...new Set(list)].sort((a, b) => a.localeCompare(b, 'ro', { numeric: true }));

/**
 * @returns {import('react').JSX.Element}
 */
export default function CaminePage() {
  const [names, setNames] = useState(null);
  const [details, setDetails] = useState({});
  const [failed, setFailed] = useState({});
  const [toggling, setToggling] = useState({});
  const [error, setError] = useState(null);
  /** Emailurile trimise azi, pe cămine (`{ P20: { sent, failed, ... } }`). `null` = încă neîncărcate. */
  const [emailUsage, setEmailUsage] = useState(null);
  /**
   * Fereastra de ștergere: `null` când e închisă, altfel ce cămin ștergem, dacă cererea e în curs
   * (`busy`) și eroarea de la server, dacă a eșuat.
   * @type {[{ name: string, busy: boolean, error: string | null } | null, Function]}
   */
  const [deleting, setDeleting] = useState(null);
  const { showToast } = useSession();
  const mounted = useRef(true);

  /**
   * Încarcă emailurile de azi. Dacă nu merge, cardurile funcționează oricum, deci doar notăm eroarea
   * în consolă și lăsăm cifrele cum erau.
   */
  const loadEmailUsage = useCallback(async () => {
    try {
      const usage = await emailUsageApi.today();
      if (mounted.current) setEmailUsage(usage);
    } catch (err) {
      console.warn('email-usage', err);
    }
  }, []);

  /** Încarcă lista căminelor și detaliile fiecăruia. */
  const loadAll = useCallback(async () => {
    try {
      const list = await caminApi.names();
      if (!mounted.current) return;
      setNames(list);
      setError(null);
      list.forEach((name) => {
        caminApi
          .details(name)
          .then((d) => {
            if (mounted.current) setDetails((prev) => ({ ...prev, [name]: d }));
          })
          .catch(() => {
            if (mounted.current) setFailed((prev) => ({ ...prev, [name]: true }));
          });
      });
    } catch (err) {
      if (mounted.current) setError(err.message);
    }
  }, []);

  /**
   * Aplică un cămin primit live: îl adaugă în listă dacă e nou și îi pune detaliile pe card.
   *
   * @param {object} camin `CaminResponse` trimis de server.
   */
  const applyLiveCamin = useCallback((camin) => {
    setNames((prev) => sortNames([...(prev ?? []), camin.caminName]));
    setDetails((prev) => ({ ...prev, [camin.caminName]: camin }));
    setFailed((prev) => ({ ...prev, [camin.caminName]: false }));
  }, []);

  /**
   * Scoate din listă un cămin șters (mesaj live). Fără asta, cardul ar rămâne pe ecran până la refresh.
   *
   * @param {string} name Numele căminului șters.
   */
  const removeLiveCamin = useCallback((name) => {
    const without = (prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    };
    setNames((prev) => (prev ? prev.filter((n) => n !== name) : prev));
    setDetails(without);
    setFailed(without);
  }, []);

  useEffect(() => {
    mounted.current = true;
    queueMicrotask(loadAll);
    queueMicrotask(loadEmailUsage);
    /* emailurile nu vin live: le cerem din nou o dată pe minut, cât timp pagina e deschisă */
    const emailTimer = setInterval(loadEmailUsage, 60_000);
    const onCamin = (event) => {
      if (event.detail.action === 'UPSERT') applyLiveCamin(event.detail.camin);
      if (event.detail.action === 'DELETE') removeLiveCamin(event.detail.caminName);
    };
    window.addEventListener(LIVE_EVENTS.CAMINE, onCamin);
    window.addEventListener(LIVE_EVENTS.RECONNECTED, loadAll);
    return () => {
      mounted.current = false;
      clearInterval(emailTimer);
      window.removeEventListener(LIVE_EVENTS.CAMINE, onCamin);
      window.removeEventListener(LIVE_EVENTS.RECONNECTED, loadAll);
    };
  }, [loadAll, applyLiveCamin, removeLiveCamin, loadEmailUsage]);

  /* totalul pe toate căminele; contează mai ales dacă toate trimit prin același cont (relay Workspace) */
  const emailTotals = Object.values(emailUsage ?? {}).reduce(
    (acc, u) => ({ sent: acc.sent + u.sent, failed: acc.failed + u.failed }),
    { sent: 0, failed: 0 },
  );

  /**
   * Activează / dezactivează un cămin.
   *
   * @param {string} name
   */
  const handleToggleActive = async (name) => {
    const current = details[name];
    if (!current || toggling[name]) return;
    setToggling((prev) => ({ ...prev, [name]: true }));
    setError(null);
    try {
      const updated = await caminApi.setActive(current.id, current.isActive === false);
      setDetails((prev) => ({ ...prev, [name]: updated ?? { ...current, isActive: current.isActive === false } }));
    } catch (err) {
      setError(`${name}: ${err.message}`);
    } finally {
      setToggling((prev) => ({ ...prev, [name]: false }));
    }
  };

  /**
   * Șterge căminul din fereastra de confirmare. La succes îl scoatem din listă imediat (nu așteptăm
   * mesajul live) și arătăm un mesaj. La eroare fereastra rămâne deschisă, cu motivul.
   */
  const handleDelete = async () => {
    if (!deleting || deleting.busy) return;
    const { name } = deleting;
    setDeleting({ name, busy: true, error: null });
    try {
      await caminApi.remove(name);
      removeLiveCamin(name);
      setDeleting(null);
      showToast(`Căminul ${name} a fost șters.`, 'info');
    } catch (err) {
      setDeleting({ name, busy: false, error: err.message });
    }
  };

  return (
    <section>
      <div className="sa-page-head">
        <h2 className="sa-page-title">Cămine</h2>
        <p className="sa-page-sub">
          Alege un cămin ca să-i administrezi spălătoria, sau activează / dezactivează spălătoria lui. Căminele noi apar
          aici imediat ce sunt înregistrate.
        </p>
        {emailUsage && (
          <p className="sa-page-sub">
            Emailuri trimise azi, în total: <strong>{emailTotals.sent}</strong>
            {emailTotals.failed > 0 && <span className="sa-email-fail"> · {emailTotals.failed} eșuate</span>}
          </p>
        )}
      </div>

      {error && (
        <p className="sa-error" role="alert">
          {error}
        </p>
      )}
      {!names && !error && <p className="sa-page-sub">Se încarcă...</p>}
      {names && names.length === 0 && <p className="sa-page-sub">Nu există încă niciun cămin.</p>}

      <div className="sa-grid" data-tutorial="superadmin-dorm-list">
        {(names ?? []).map((name) => (
          <CaminCard
            key={name}
            name={name}
            details={details[name]}
            failed={failed[name]}
            toggling={toggling[name]}
            onToggleActive={() => handleToggleActive(name)}
            onDelete={() => setDeleting({ name, busy: false, error: null })}
            emailUsage={emailUsage ? (emailUsage[name] ?? { sent: 0, failed: 0, lastError: null }) : null}
          />
        ))}
      </div>

      {deleting && (
        <DeleteCaminDialog
          name={deleting.name}
          busy={deleting.busy}
          error={deleting.error}
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      )}
    </section>
  );
}
