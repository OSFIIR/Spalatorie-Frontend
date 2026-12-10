/**
 * @fileoverview Caseta roșie din capul paginii care arată ce API-uri au picat sau nu există.
 *
 * DE CE EXISTĂ
 * Fără ea, când un endpoint lipsește (404) sau serverul cade, multe secțiuni rămân pur și simplu
 * goale, iar motivul apare doar în consola browserului. Caseta arată pe ecran exact ce cerere a
 * căzut, cu ce cod și de câte ori, ca super adminul să știe imediat ce e stricat.
 *
 * CINE O VEDE
 * Doar `SUPER_ADMIN`. `App.jsx` o pune pe pagină numai pentru el; `GIVEN_SUPER_ADMIN` (care vede
 * doar pop-up-urile) nu primește aceste detalii tehnice.
 *
 * DE UNDE VIN DATELE
 * Din `api/failures.js`, unde clientul HTTP și conexiunea live notează fiecare cădere. Componenta
 * se abonează la acel jurnal cu `useSyncExternalStore`: un hook React făcut exact pentru date ținute
 * în afara React. La fiecare cădere nouă, React redesenează caseta singur.
 */
import { useSyncExternalStore } from 'react';
import { FiAlertTriangle, FiX } from 'react-icons/fi';
import { clearFailures, dismissFailure, getFailures, subscribeFailures } from '@/api/failures';

/**
 * Ora la care a căzut ultima oară, de exemplu „14:32:05”.
 *
 * @param {number} timestamp
 * @returns {string}
 */
const formatTime = (timestamp) =>
  new Date(timestamp).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/**
 * Codul afișat pe fiecare rând: „404”, „500” sau „fără răspuns” când serverul nu a răspuns deloc.
 *
 * @param {import('@/api/failures').ApiFailure} failure
 * @returns {string}
 */
const statusLabel = (failure) => {
  if (failure.method === 'LIVE') return 'live';
  return failure.status === 0 ? 'fără răspuns' : String(failure.status);
};

/**
 * Caseta cu API-urile căzute. Nu desenează nimic cât timp totul merge.
 *
 * @returns {JSX.Element | null}
 */
export default function ApiFailuresPanel() {
  const failures = useSyncExternalStore(subscribeFailures, getFailures);

  if (failures.length === 0) return null;

  return (
    <section className="sa-api-failures" role="alert" aria-label="API-uri cu probleme">
      <div className="sa-api-failures__head">
        <FiAlertTriangle size={18} aria-hidden="true" />
        <strong className="sa-api-failures__title">
          {failures.length === 1 ? 'Un API are probleme' : `${failures.length} API-uri au probleme`}
        </strong>
        <button type="button" className="sa-api-failures__clear" onClick={clearFailures}>
          Ascunde tot
        </button>
      </div>
      <ul className="sa-api-failures__list">
        {failures.map((failure) => (
          <li key={failure.key} className="sa-api-failures__row">
            <span className="sa-api-failures__status">{statusLabel(failure)}</span>
            <code className="sa-api-failures__path">
              {failure.method !== 'LIVE' && `${failure.method} `}
              {failure.path || '(adresă necunoscută)'}
            </code>
            <span className="sa-api-failures__message">{failure.message}</span>
            <span className="sa-api-failures__meta">
              {failure.count > 1 && `×${failure.count} · `}
              {formatTime(failure.lastAt)}
            </span>
            <button
              type="button"
              className="sa-api-failures__dismiss"
              onClick={() => dismissFailure(failure.key)}
              aria-label={`Ascunde ${failure.path}`}
            >
              <FiX size={14} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
