/**
 * @fileoverview Cardul unui cămin, pe cinci zone, de sus în jos: numele și starea, cifrele principale
 * (mașini, uscătoare, sloturi), detaliile ca rânduri „etichetă — valoare”, comutatorul activ/inactiv și,
 * mereu jos, acțiunile („Administrează” și ștergerea).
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
      {/* 1. Capul: numele căminului și starea lui. */}
      <header className="sa-camin__top">
        <h3 className="sa-camin__name">{name}</h3>
        {details && (
          <span className={`sa-badge ${isActive ? 'sa-badge--on' : 'sa-badge--off'}`}>
            {isActive ? 'Activ' : 'Inactiv'}
          </span>
        )}
      </header>

      {details ? (
        <>
          {/* 2. Cifrele principale, pe trei coloane egale. */}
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

          {/* 3. Detaliile, ca rânduri „etichetă — valoare”: etichetele aliniate la stânga, valorile la dreapta,
              ca ochiul să găsească repede informația pe toate cardurile. `<dl>` e lista HTML pentru perechi. */}
          <dl className="sa-camin__info">
            <div className="sa-camin__row">
              <dt>
                <FiClock size={14} aria-hidden="true" /> Program
              </dt>
              <dd>
                {hhmm(details.program?.startTime)} – {hhmm(details.program?.endTime)}
              </dd>
            </div>
            <div className="sa-camin__row">
              <dt>
                <FiCalendar size={14} aria-hidden="true" /> Rezervări în avans
              </dt>
              <dd>{details.nrMaxZile} zile</dd>
            </div>
            {emailUsage && (
              <div
                className="sa-camin__row"
                title={
                  emailUsage.lastError
                    ? `${emailUsage.lastError}${emailUsage.lastErrorAt ? ` (${emailUsage.lastErrorAt})` : ''}`
                    : undefined
                }
              >
                <dt>
                  <FiMail size={14} aria-hidden="true" /> Emailuri azi
                </dt>
                <dd>
                  {emailUsage.sent}
                  {emailUsage.failed > 0 && <span className="sa-email-fail">· {emailUsage.failed} eșuate</span>}
                </dd>
              </div>
            )}
          </dl>

          {emailUsage?.lastError && (
            <p className="sa-email-error" role="alert">
              {emailUsage.lastError}
            </p>
          )}

          {/* 4. Comutatorul activ/inactiv. */}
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
        </>
      ) : (
        <p className="sa-muted sa-camin__note">{failed ? 'Nu s-au putut încărca detaliile.' : 'Se încarcă...'}</p>
      )}

      {/* 5. Acțiunile, mereu jos (`margin-top: auto`), ca butoanele să fie la aceeași înălțime pe toate
          cardurile de pe un rând. Ștergerea e doar o iconiță roșie, lângă „Administrează”, ca să nu fie
          apăsată din greșeală; numele ei complet îl citesc cititoarele de ecran și apare la hover. */}
      <footer className="sa-camin__actions">
        <a className="sa-camin__go" href={caminApi.adminUrl(name)}>
          Administrează <FiArrowRight size={16} aria-hidden="true" />
        </a>
        <button
          type="button"
          className="sa-camin__delete"
          onClick={onDelete}
          aria-label={`Șterge căminul ${name}`}
          title="Șterge căminul"
        >
          <FiTrash2 size={16} aria-hidden="true" />
        </button>
      </footer>
    </article>
  );
}
