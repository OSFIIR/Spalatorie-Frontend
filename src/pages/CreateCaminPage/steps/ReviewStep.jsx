/**
 * @fileoverview Pasul 6: rezumatul datelor și acceptarea regulamentului (cu semnătură DocuSeal).
 *
 * FLUXUL SEMNĂRII
 * 1. Adminul bifează „Am citit și accept regulamentul”.
 * 2. Se deschide fereastra cu documentul DocuSeal, pe care trebuie să-l semneze.
 * 3. Dacă semnează, bifa rămâne și butonul „Creează căminul” devine activ.
 * 4. Dacă închide fereastra fără să semneze (sau refuză), bifa se scoate automat.
 * Dacă a semnat deja o dată și debifează/rebifează, nu trebuie să semneze din nou.
 */
import { Suspense, lazy, useState } from 'react';
import { FiEdit2 } from 'react-icons/fi';
import { REGULATION_SIGN_URL, STEPS, roomsFromRanges } from '../createCaminModel';
import { DRYER_STYLES } from '@/models/settingsModel';

/**
 * Fereastra de semnare se încarcă doar când e deschisă (`lazy`). Biblioteca DocuSeal e mare, iar fără asta
 * ar fi descărcată de fiecare student la prima deschidere a aplicației, deși o folosește doar această pagină.
 */
const RegulationSignDialog = lazy(() => import('@/components/RegulationSignDialog/RegulationSignDialog'));

/**
 * @param {object} props
 * @param {import('./AdminStep').StepForm} props.form
 * @param {(stepIndex: number) => void} props.onEditStep Duce userul înapoi la un pas, ca să corecteze.
 * @param {boolean} props.signed Dacă regulamentul a fost deja semnat.
 * @param {(signed: boolean) => void} props.onSignedChange
 */
export default function ReviewStep({ form, onEditStep, signed, onSignedChange }) {
  const { values, errors, set, disabled } = form;
  const [signing, setSigning] = useState(false);
  const rooms = roomsFromRanges(values.camere);

  /** Bifa de acceptare: dacă nu e semnat încă, deschide semnarea în loc să bifeze direct. */
  const handleAcceptChange = (e) => {
    if (!e.target.checked) {
      set({ accepted: false });
      return;
    }
    if (signed) {
      set({ accepted: true });
      return;
    }
    set({ accepted: true });
    setSigning(true);
  };

  /** Semnătura a fost finalizată în DocuSeal. */
  const handleSigned = () => {
    onSignedChange(true);
    set({ accepted: true });
  };

  /** Fereastra s-a închis: dacă nu s-a semnat, scoatem bifa. */
  const handleClose = (completed) => {
    setSigning(false);
    if (!completed && !signed) set({ accepted: false });
  };

  /** Secțiunile rezumatului: titlu, pasul la care se editează, rândurile de afișat. */
  const sections = [
    { step: 0, rows: [['Nume', `${values.lastName} ${values.firstName}`.trim()], ['Email', values.email], ['Telefon', values.phone], ['Camera ta', values.room]] },
    { step: 1, rows: [['Cămin', values.caminName], ['Program', `${values.startTime} – ${values.endTime}`], ['Mașini / uscătoare', `${values.nrMasini} / ${values.nrUscatoare}`], ['Uscătoare', values.dryerStyle === DRYER_STYLES.FIRST_COME ? 'Primul venit, primul servit' : 'Cu orar, ca mașinile'], ['Intervale pe zi', values.intervaleMax], ['Zile în avans', values.nrMaxZile]] },
    { step: 2, rows: [['Email cămin', values.caminEmail], ['Parolă aplicație', values.caminPassword ? 'completată' : '—']] },
    { step: 3, rows: [['Locuri / cameră', values.nrLocCamera], ['Camere', `${rooms.length}`]] },
    { step: 4, rows: [['Documente', values.documents.map((d) => d.file.name).join(', ') || '—']] },
  ];

  return (
    <>
      <p className="create-camin__lead">Verifică datele. Le poți modifica și după creare, din panoul de admin.</p>

      <div className="create-camin__summary">
        {sections.map(({ step, rows }) => (
          <section key={step} className="create-camin__summary-section">
            <div className="create-camin__summary-head">
              <h3 className="create-camin__summary-title">{STEPS[step].title}</h3>
              <button type="button" className="create-camin__edit" onClick={() => onEditStep(step)} disabled={disabled}>
                <FiEdit2 size={13} aria-hidden="true" /> Modifică
              </button>
            </div>
            <dl className="create-camin__summary-rows">
              {rows.map(([label, value]) => (
                <div key={label} className="create-camin__summary-row">
                  <dt>{label}</dt>
                  <dd>{value || '—'}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <label className="auth-page__check create-camin__accept">
        <input type="checkbox" checked={values.accepted} onChange={handleAcceptChange} disabled={disabled} />
        <span>
          Am citit și accept regulamentul spălătoriei și îmi asum administrarea căminului.
          {signed && <strong className="create-camin__signed"> Semnat ✓</strong>}
        </span>
      </label>
      {errors.accepted && <p className="form-field__error">{errors.accepted}</p>}

      {signing && (
        <Suspense fallback={null}>
          <RegulationSignDialog src={REGULATION_SIGN_URL} onSigned={handleSigned} onClose={handleClose} />
        </Suspense>
      )}
    </>
  );
}
