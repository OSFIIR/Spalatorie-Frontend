/**
 * @fileoverview Pasul 6: rezumatul datelor și acceptarea termenilor.
 *
 * FLUXUL ACCEPTĂRII
 * 1. Adminul bifează „Am citit și accept termenii și condițiile”.
 * 2. În loc să se bifeze direct, se deschide fereastra cu termenii (`TermsDialog`).
 * 3. În fereastră, „Accept termenii” se activează abia după ce adminul a derulat textul până la capăt și
 *    au trecut 30 de secunde (`TERMS_MIN_READ_SECONDS`): își asumă administrarea căminului, deci termenii
 *    trebuie măcar parcurși, nu acceptați dintr-un click.
 * 4. „Accept termenii” → bifa rămâne și butonul „Creează căminul” devine activ.
 * 5. Închide fereastra fără să accepte → bifa nu se pune.
 *
 * Sub acceptare e a doua bifă, separată și opțională: emailuri cu noutăți de la OSFIIR. Pornește bifată
 * (la fel ca la înregistrarea unui student); cine nu le vrea o debifează. Nu blochează crearea căminului.
 */
import { useState } from 'react';
import { FiEdit2 } from 'react-icons/fi';
import { STEPS, roomsFromRanges } from '../createCaminModel';
import { DRYER_STYLES } from '@rares/models/settingsModel';
import TermsDialog from '@rares/components/legal/TermsDialog/TermsDialog';
import CaptchaWidget from '@rares/components/forms/CaptchaWidget/CaptchaWidget';
import { t } from '@rares/i18n/i18n';

/** Câte secunde trebuie să stea deschiși termenii înainte ca „Accept termenii” să se activeze. */
const TERMS_MIN_READ_SECONDS = 30;

/**
 * @param {object} props
 * @param {import('./AdminStep').StepForm} props.form
 * @param {(stepIndex: number) => void} props.onEditStep Duce userul înapoi la un pas, ca să corecteze.
 */
export default function ReviewStep({ form, onEditStep, onCaptchaToken, captchaResetKey }) {
  const { values, errors, set, disabled } = form;
  const [termsOpen, setTermsOpen] = useState(false);
  const rooms = roomsFromRanges(values.camere);

  /** Bifa de acceptare: debifarea merge direct, bifarea deschide întâi termenii. */
  const handleAcceptChange = (e) => {
    if (e.target.checked) setTermsOpen(true);
    else set({ accepted: false });
  };

  /** Secțiunile rezumatului: titlu, pasul la care se editează, rândurile de afișat. */
  const sections = [
    {
      step: 0,
      rows: [
        ['Nume', `${values.lastName} ${values.firstName}`.trim()],
        ['Email', values.email],
        ['Telefon', values.phone],
        ['Camera ta', values.room],
      ],
    },
    {
      step: 1,
      rows: [
        ['Cămin', values.caminName],
        ['Program', `${values.startTime} – ${values.endTime}`],
        ['Mașini / uscătoare', `${values.nrMasini} / ${values.nrUscatoare}`],
        [
          'Uscătoare',
          values.dryerStyle === DRYER_STYLES.FIRST_COME ? t('Primul venit, primul servit') : t('Cu orar, ca mașinile'),
        ],
        ['Intervale pe zi', values.intervaleMax],
        ...(Number(values.nrUscatoare) > 0 ? [['Intervale pe zi la uscătoare', values.dryerMaxInt]] : []),
        ['Zile în avans', values.nrMaxZile],
      ],
    },
    {
      step: 2,
      rows: [
        ['Email cămin', values.caminEmail],
        ['Parolă aplicație', values.caminPassword ? t('completată') : '—'],
      ],
    },
    {
      step: 3,
      rows: [
        ['Locuri / cameră', values.nrLocCamera],
        ['Camere', `${rooms.length}`],
        [
          'Camere speciale',
          values.camereSpeciale
            .map((n) => n.trim())
            .filter(Boolean)
            .join(', ') || '—',
        ],
      ],
    },
    { step: 4, rows: [['Documente', values.documents.map((d) => d.file.name).join(', ') || '—']] },
  ];

  return (
    <>
      <p className="create-camin__lead">
        {t('Verifică datele. Le poți modifica și după creare, din panoul de admin.')}
      </p>

      <div className="create-camin__summary">
        {sections.map(({ step, rows }) => (
          <section key={step} className="create-camin__summary-section">
            <div className="create-camin__summary-head">
              <h3 className="create-camin__summary-title">{t(STEPS[step].title)}</h3>
              <button type="button" className="create-camin__edit" onClick={() => onEditStep(step)} disabled={disabled}>
                <FiEdit2 size={13} aria-hidden="true" /> {t('Modifică')}
              </button>
            </div>
            <dl className="create-camin__summary-rows">
              {rows.map(([label, value]) => (
                <div key={label} className="create-camin__summary-row">
                  <dt>{t(label)}</dt>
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
          {t('Am citit și accept')}{' '}
          <button type="button" className="auth-page__inline-link" onClick={() => setTermsOpen(true)}>
            {t('termenii și condițiile')}
          </button>{' '}
          {t('și îmi asum administrarea căminului.')}
        </span>
      </label>
      {errors.accepted && <p className="form-field__error">{errors.accepted}</p>}

      <label className="auth-page__check">
        <input
          type="checkbox"
          checked={values.emailing}
          onChange={(e) => set({ emailing: e.target.checked })}
          disabled={disabled}
        />
        <span>{t('Vreau să primesc emailuri cu noutăți de la OSFIIR. Poți renunța oricând din profil.')}</span>
      </label>

      {onCaptchaToken && <CaptchaWidget onToken={onCaptchaToken} resetKey={captchaResetKey} />}

      {termsOpen && (
        <TermsDialog
          requireScroll
          minReadSeconds={TERMS_MIN_READ_SECONDS}
          onAccept={() => {
            set({ accepted: true });
            setTermsOpen(false);
          }}
          onClose={() => setTermsOpen(false)}
        />
      )}
    </>
  );
}
