/**
 * @fileoverview Mesajul „Nu s-a salvat” afișat chiar în formular, sub butoane.
 *
 * DE CE, PE LÂNGĂ TOAST?
 * Toast-ul (notificarea din colț) dispare după câteva secunde și e ușor de ratat. Dacă salvarea eșuează
 * (de ex. serverul refuză noul număr de telefon), utilizatorul trebuie să vadă clar, lângă câmpurile pe
 * care le-a completat, că modificarea NU s-a păstrat. Mesajul rămâne până când reîncearcă sau schimbă ceva.
 *
 * `role="alert"` face ca cititoarele de ecran să anunțe mesajul imediat ce apare.
 *
 * Exemplu:
 *   const [saveError, setSaveError] = useState(null);
 *   // în `catch`: setSaveError(userMessage(err));
 *   <SaveError message={saveError} />
 */
import { t } from '@rares/i18n/i18n';
import './SaveError.scss';

/**
 * @param {object} props
 * @param {string | null | undefined} props.message Explicația erorii. Fără mesaj, componenta nu afișează nimic.
 * @param {string} [props.title] Începutul mesajului. Implicit „Nu s-a salvat.”.
 * @returns {import('react').JSX.Element | null}
 */
export default function SaveError({ message, title }) {
  if (!message) return null;
  return (
    <p className="save-error" role="alert">
      {title || t('Nu s-a salvat.')} {message}
    </p>
  );
}
