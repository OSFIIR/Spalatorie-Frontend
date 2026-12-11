/**
 * @fileoverview Cardul unui cămin: nume, comutator activ/inactiv, mașini, uscătoare, limită, program și
 * link „Administrează”.
 *
 * Cardul nu mai e un link întreg (cum era înainte), pentru că acum conține și comutatorul: un click pe
 * comutator nu trebuie să deschidă căminul. Doar butonul „Administrează” duce în aplicația principală,
 * direct în acest cămin, ca super admin. Folosim `<a href>` pentru că e alt site, nu o pagină a panoului.
 */
import { FiArrowRight, FiCalendar, FiClock, FiMail, FiTrash2 } from 'react-icons/fi';
import { caminApi } from '@/api/caminApi';
import ToggleSwitch from '@/components/ToggleSwitch/ToggleSwitch';

/**
 * @param {string} t Ora de la server (`08:00:00`).
 * @returns {string} `08:00`.
 */
const hhmm = (t) => String(t ?? '').slice(0, 5);

/**
 * @param {object} props
 * @param {string} props.name Numele căminului.
 * @param {object} [props.details] Detaliile (lipsesc cât timp se încarcă).
 * @param {boolean} [props.failed] Detaliile nu au putut fi încărcate.
 * @param {boolean} [props.toggling] Se salvează schimbarea activ/inactiv.
 * @param {() => void} props.onToggleActive Chemată la click pe comutator.
 * @param {() => void} props.onDelete Chemată la click pe „Șterge căminul” (deschide confirmarea).
 * @param {{ sent: number, failed: number, lastError: string | null, lastErrorAt?: string | null } | null} [props.emailUsage]
 *   Emailurile trimise azi de cămin; `null` cât timp nu s-au încărcat. Eșecurile apar cu roșu, iar textul
 *   erorii (ex. „parola de aplicație e greșită”) apare când ții mouse-ul pe ele.
 */
export default function CaminCard({ name, details, failed, toggling, onToggleActive, onDelete, emailUsage = null }) {
  const isActive = details?.isActive !== false;

  return (
    <article className={`sa-card sa-camin ${details && !isActive ? 'sa-camin--off' : ''}`}>
      <div className="sa-camin__top">
        <span className="sa-camin__name">{name}</span>
        {details && (
          <span className={`sa-badge ${isActive ? 'sa-badge--on' : 'sa-badge--off'}`}>
            {isActive ? 'Activ' : 'Inactiv'}
          </span>
        )}
      </div>

      {details ? (
        <div className="sa-camin__stats">
          <div className="sa-stat">
            <span className="sa-stat__value">{details.nrMasini}</span>
            <span className="sa-stat__label">Mașini</span>
          </div>
          <div className="sa-stat">
            <span className="sa-stat__value">{details.nrUscatoare}</span>
            <span className="sa-stat__label">Uscătoare</span>
          </div>
          <div className="sa-stat">
            <span className="sa-stat__value">{details.intervaleMax}</span>
            <span className="sa-stat__label">Sloturi/zi</span>
          </div>
        </div>
      ) : (
        <p className="sa-muted sa-camin__note">
          {failed ? 'Nu s-au putut încărca detaliile.' : 'Se încarcă...'}
        </p>
      )}

      {details && (
        <div className="sa-camin__meta">
          <span><FiClock size={14} aria-hidden="true" /> {hhmm(details.program?.startTime)} – {hhmm(details.program?.endTime)}</span>
          <span><FiCalendar size={14} aria-hidden="true" /> {details.nrMaxZile} zile în avans</span>
          {emailUsage && (
            <span title={emailUsage.lastError ? `${emailUsage.lastError}${emailUsage.lastErrorAt ? ` (${emailUsage.lastErrorAt})` : ''}` : undefined}>
              <FiMail size={14} aria-hidden="true" /> {emailUsage.sent} emailuri azi
              {emailUsage.failed > 0 && <span className="sa-email-fail">· {emailUsage.failed} eșuate</span>}
            </span>
          )}
        </div>
      )}

      {details && emailUsage?.lastError && (
        <p className="sa-email-error" role="alert">{emailUsage.lastError}</p>
      )}

      {details && (
        <div className="sa-camin__active">
          <span>
            <strong>Spălătorie activă</strong>
            <span className="sa-muted">{isActive ? 'Studenții o pot folosi.' : 'Studenții văd doar un mesaj.'}</span>
          </span>
          <ToggleSwitch
            checked={isActive}
            onChange={onToggleActive}
            disabled={toggling}
            label={isActive ? `Dezactivează căminul ${name}` : `Activează căminul ${name}`}
          />
        </div>
      )}

      <a className="sa-camin__go" href={caminApi.adminUrl(name)}>
        Administrează <FiArrowRight size={16} aria-hidden="true" />
      </a>

      {/* Ștergerea e rară și definitivă: buton mic, roșu, separat de „Administrează”. */}
      <button type="button" className="sa-btn sa-btn--danger sa-btn--small sa-camin__delete" onClick={onDelete}>
        <FiTrash2 size={14} aria-hidden="true" /> Șterge căminul
      </button>
    </article>
  );
}
