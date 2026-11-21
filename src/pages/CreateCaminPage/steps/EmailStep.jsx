/**
 * @fileoverview Pasul 3: emailul căminului, de pe care aplicația trimite notificările.
 *
 * Aplicația trimite emailurile prin contul Gmail al căminului. Google nu permite folosirea parolei
 * obișnuite de către o aplicație, așa că adminul creează o „parolă de aplicație” (16 litere), valabilă doar
 * pentru trimiterea de emailuri. Pasul explică cum se obține și câte emailuri se pot trimite pe zi.
 */
import { FiExternalLink, FiMail } from 'react-icons/fi';
import FormField from '@/components/FormField/FormField';
import { OFFICE_EMAIL, isGmail } from '../createCaminModel';

/** Pașii de obținere a parolei de aplicație Google, în ordine. */
const APP_PASSWORD_STEPS = [
  <>Intră în contul Gmail al căminului (nu în contul tău personal).</>,
  <>
    Activează <strong>Verificarea în doi pași</strong> din{' '}
    <a href="https://myaccount.google.com/security" target="_blank" rel="noopener noreferrer">
      Contul Google → Securitate <FiExternalLink size={12} aria-hidden="true" />
    </a>
    . Fără ea, Google nu permite parole de aplicație.
  </>,
  <>
    Deschide{' '}
    <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer">
      myaccount.google.com/apppasswords <FiExternalLink size={12} aria-hidden="true" />
    </a>
    .
  </>,
  <>Scrie un nume, de exemplu <em>Spălătorie OSFIIR</em>, și apasă <strong>Creează</strong>.</>,
  <>Copiază codul de 16 litere afișat și lipește-l mai jos. Spațiile nu contează.</>,
];

/**
 * @param {{ form: import('./AdminStep').StepForm }} props
 */
export default function EmailStep({ form }) {
  const { values, errors, change, disabled } = form;
  const gmail = isGmail(values.caminEmail);

  return (
    <>
      <p className="create-camin__lead">
        De pe acest email, aplicația trimite studenților confirmările de rezervare, anulările și anunțurile de
        mentenanță. Folosește o adresă a căminului, nu una personală.
      </p>

      <FormField
        label="Emailul căminului"
        type="email"
        autoComplete="off"
        placeholder="ex. spalatorie.p20@gmail.com"
        value={values.caminEmail}
        onChange={change('caminEmail')}
        disabled={disabled}
        error={errors.caminEmail}
      />

      <div className="create-camin__info">
        <h3 className="create-camin__info-title">Cum obții parola de aplicație</h3>
        <ol className="create-camin__steps">
          {APP_PASSWORD_STEPS.map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
        <p className="create-camin__note">
          Parola obișnuită a contului <strong>nu funcționează</strong>. Dacă schimbi parola contului Google,
          parola de aplicație se anulează și trebuie creată una nouă (o poți actualiza din panoul de admin).
        </p>
      </div>

      <FormField
        label={gmail ? 'Parola de aplicație (16 litere)' : 'Parola de aplicație'}
        type="password"
        autoComplete="off"
        placeholder={gmail ? 'abcd efgh ijkl mnop' : undefined}
        value={values.caminPassword}
        onChange={change('caminPassword')}
        disabled={disabled}
        error={errors.caminPassword}
        hint="Parola e salvată criptat și e folosită doar pentru trimiterea emailurilor."
      />

      <div className="create-camin__info">
        <h3 className="create-camin__info-title">Câte emailuri se pot trimite</h3>
        <p className="create-camin__note">
          Un cont Gmail gratuit poate trimite cam <strong>500 de emailuri pe zi</strong> (numărate pe destinatar).
        </p>
        <ul className="create-camin__limits">
          <li><span>Rezervare nouă</span><strong>1 email</strong></li>
          <li><span>Rezervare anulată</span><strong>1 email</strong></li>
          <li><span>Anunț de mentenanță</span><strong>1 email / student</strong></li>
        </ul>
        <p className="create-camin__note">
          Exemplu: un cămin cu 300 de studenți și 150 de rezervări pe zi folosește ~150 de emailuri. Un anunț de
          mentenanță către toți mai consumă 300, deci în ziua aceea se ajunge aproape de limită. Peste limită,
          rezervările merg în continuare, doar că emailurile nu mai pleacă până a doua zi.
        </p>
      </div>

      <div className="create-camin__info create-camin__info--accent">
        <FiMail size={18} aria-hidden="true" className="create-camin__info-icon" />
        <p className="create-camin__note">
          Vrei o adresă <strong>Google Workspace</strong> (ex. <em>p20@osfiir.ro</em>, până la ~2000 de emailuri pe
          zi)? Scrie-ne la <a href={`mailto:${OFFICE_EMAIL}`}>{OFFICE_EMAIL}</a>. Între timp poți folosi un cont
          Gmail, pe care îl schimbi ulterior din panoul de admin.
        </p>
      </div>
    </>
  );
}
