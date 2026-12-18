/**
 * @fileoverview Pasul 3: emailul căminului, de pe care aplicația trimite notificările.
 *
 * Aplicația trimite emailurile prin contul Gmail al căminului. Google nu permite folosirea parolei
 * obișnuite de către o aplicație, așa că adminul creează o „parolă de aplicație” (16 litere), valabilă doar
 * pentru trimiterea de emailuri. Pasul explică cum se obține și câte emailuri se pot trimite pe zi.
 */
import { FiChevronRight, FiExternalLink, FiMail } from 'react-icons/fi';
import FormField from '@rares/components/forms/FormField/FormField';
import { accountTypeOf, emailLimitHint, isGmail } from '@rares/models/emailAccount';
import { OFFICE_EMAIL } from '../createCaminModel';
import { t } from '@rares/i18n/i18n';

/**
 * Pașii de obținere a parolei de aplicație Google, în ordine.
 *
 * E o funcție, nu o listă fixă: `t(...)` trebuie să ruleze la fiecare desenare, ca textele
 * să urmeze limba aleasă. O listă scrisă direct în fișier s-ar traduce o singură dată, la pornire.
 *
 * @returns {import('react').JSX.Element[]}
 */
const appPasswordSteps = () => [
  <>{t('Intră în contul Gmail al căminului (nu în contul tău personal).')}</>,
  <>
    {t('Activează')} <strong>{t('Verificarea în doi pași')}</strong> {t('din')}{' '}
    <a href="https://myaccount.google.com/security" target="_blank" rel="noopener noreferrer">
      {t('Contul Google')} <FiChevronRight size={12} aria-hidden="true" /> {t('Securitate')}{' '}
      <FiExternalLink size={12} aria-hidden="true" />
    </a>
    {t('. Fără ea, Google nu permite parole de aplicație.')}
  </>,
  <>
    {t('Deschide')}{' '}
    <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer">
      myaccount.google.com/apppasswords <FiExternalLink size={12} aria-hidden="true" />
    </a>
    .
  </>,
  <>
    {t('Scrie un nume, de exemplu')} <em>{t('Spălătorie OSFIIR')}</em>
    {t(', și apasă')} <strong>{t('Creează')}</strong>.
  </>,
  <>{t('Copiază codul de 16 litere afișat și lipește-l mai jos. Spațiile nu contează.')}</>,
];

/**
 * @param {{ form: import('./AdminStep').StepForm }} props
 */
export default function EmailStep({ form }) {
  const { values, errors, change, disabled } = form;
  const gmail = isGmail(values.caminEmail);
  /** Adresa scrisă e deja Workspace: arătăm limita ei și nu mai propunem trecerea la Workspace. */
  const workspace = accountTypeOf(values.caminEmail) === 'WORKSPACE';

  return (
    <>
      <p className="create-camin__lead">
        {t(
          'De pe acest email, aplicația trimite studenților confirmările de rezervare, anulările și anunțurile de mentenanță. Folosește o adresă a căminului, nu una personală.',
        )}
      </p>

      <FormField
        label={t('Emailul căminului')}
        type="email"
        autoComplete="off"
        placeholder={t('ex. spalatorie.p20@gmail.com')}
        value={values.caminEmail}
        onChange={change('caminEmail')}
        disabled={disabled}
        error={errors.caminEmail}
      />

      <div className="create-camin__info">
        <h3 className="create-camin__info-title">{t('Cum obții parola de aplicație')}</h3>
        <ol className="create-camin__steps">
          {appPasswordSteps().map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
        <p className="create-camin__note">
          {t('Parola obișnuită a contului')} <strong>{t('nu funcționează')}</strong>.{' '}
          {t(
            'Dacă schimbi parola contului Google, parola de aplicație se anulează și trebuie creată una nouă (o poți actualiza din panoul de admin).',
          )}
        </p>
      </div>

      <FormField
        label={gmail ? t('Parola de aplicație (16 litere)') : t('Parola de aplicație')}
        type="password"
        autoComplete="off"
        placeholder={gmail ? 'abcd efgh ijkl mnop' : undefined}
        value={values.caminPassword}
        onChange={change('caminPassword')}
        disabled={disabled}
        error={errors.caminPassword}
        hint={t('Parola e salvată criptat și e folosită doar pentru trimiterea emailurilor.')}
      />

      <div className="create-camin__info">
        <h3 className="create-camin__info-title">{t('Câte emailuri se pot trimite')}</h3>
        <p className="create-camin__note">{emailLimitHint(values.caminEmail)}</p>
        <ul className="create-camin__limits">
          <li>
            <span>{t('Rezervare nouă')}</span>
            <strong>{t('1 email')}</strong>
          </li>
          <li>
            <span>{t('Rezervare anulată')}</span>
            <strong>{t('1 email')}</strong>
          </li>
          <li>
            <span>{t('Anunț de mentenanță')}</span>
            <strong>{t('1 email / student')}</strong>
          </li>
        </ul>
        <p className="create-camin__note">
          {workspace
            ? t(
                'Exemplu: un cămin cu 300 de studenți și 150 de rezervări pe zi folosește ~150 de emailuri. Un anunț de mentenanță către toți mai consumă 300, deci în total ~450 din 2000.',
              )
            : t(
                'Exemplu: un cămin cu 300 de studenți și 150 de rezervări pe zi folosește ~150 de emailuri. Un anunț de mentenanță către toți mai consumă 300, deci în ziua aceea se ajunge aproape de limită. Peste limită, rezervările merg în continuare, doar că emailurile nu mai pleacă până a doua zi.',
              )}
        </p>
      </div>

      {!workspace && (
        <div className="create-camin__info create-camin__info--accent">
          <FiMail size={18} aria-hidden="true" className="create-camin__info-icon" />
          <p className="create-camin__note">
            {t('Vrei o adresă')} <strong>Google Workspace</strong> {t('(ex.')} <em>caminp4@osfiir.ro</em>
            {t(', până la ~2000 de emailuri pe zi)? Scrie-ne la')} <a href={`mailto:${OFFICE_EMAIL}`}>{OFFICE_EMAIL}</a>
            . {t('Între timp poți folosi un cont Gmail, pe care îl schimbi ulterior din panoul de admin.')}
          </p>
        </div>
      )}
    </>
  );
}
