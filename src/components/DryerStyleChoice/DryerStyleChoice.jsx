/**
 * @fileoverview Alegerea modului în care se folosesc uscătoarele: „ca mașinile” (cu orar) sau „primul venit,
 * primul servit”. Apare în două locuri, cu același aspect: la crearea căminului și în setările din panoul de admin.
 *
 * CUM E FĂCUTĂ
 * Două carduri mari, fiecare fiind de fapt un `<input type="radio">` ascuns într-un `<label>`. Un click oriunde pe
 * card bifează varianta, iar tastatura funcționează ca la orice grup de butoane radio (Tab intră în grup,
 * săgețile schimbă varianta). `name` trebuie să fie același pentru ambele, ca browserul să știe că doar una
 * poate fi aleasă.
 *
 * COMPONENTĂ „CONTROLATĂ”
 * Nu ține singură valoarea: o primește prin `value` și anunță schimbarea prin `onChange`. Părintele (formularul de
 * creare sau panoul de admin) decide ce face cu ea: o pune în formular, o salvează la server etc.
 */
import { FiCalendar, FiZap } from 'react-icons/fi';
import { DRYER_STYLES } from '@/models/settingsModel';
import './DryerStyleChoice.scss';
import { t } from '@/i18n/i18n';

/** Cele două variante, cu textele afișate. Ordinea de aici e ordinea de pe ecran. */
const OPTIONS = [
  {
    value: DRYER_STYLES.SAME,
    icon: FiCalendar,
    title: 'La fel ca mașinile de spălat',
    summary: 'Uscătoarele au orar și se rezervă din timp.',
    details: [
      'Studentul deschide orarul uscătorului și alege intervalele de 30 de minute, cu zile înainte.',
      'Potrivit când sunt puține uscătoare și multă cerere, ca fiecare să-și poată planifica uscarea.',
    ],
  },
  {
    value: DRYER_STYLES.FIRST_COME,
    icon: FiZap,
    title: 'Primul venit, primul servit',
    summary: 'Fără rezervări din timp: cine găsește uscătorul liber îl pornește.',
    details: [
      'Pe cardul uscătorului liber apare butonul „Pornește acum”. Studentul alege cât durează programul (30 min – 2 h).',
      'Ceilalți văd uscătorul ocupat și cât timp mai e până se eliberează, iar studentul primește o notificare când se termină.',
      'Potrivit când uscătoarele sunt de obicei libere și nu are rost să fie rezervate cu zile înainte.',
    ],
  },
];

/**
 * @param {object} props
 * @param {'SAME' | 'FIRST_COME'} props.value Varianta aleasă acum.
 * @param {(value: 'SAME' | 'FIRST_COME') => void} props.onChange Chemată cu noua variantă.
 * @param {boolean} [props.disabled] Blochează alegerea (ex. cât timp se salvează).
 * @param {string} [props.name] Numele grupului de butoane radio; trebuie să fie unic în pagină.
 * @returns {import('react').JSX.Element}
 */
const DryerStyleChoice = ({ value, onChange, disabled = false, name = 'dryer-style' }) => (
  <div className="dryer-style" role="radiogroup" aria-label={t('Cum se folosesc uscătoarele')}>
    {OPTIONS.map(({ value: optionValue, icon: Icon, title, summary, details }) => {
      const checked = value === optionValue;
      return (
        <label
          key={optionValue}
          className={`dryer-style__option ${checked ? 'dryer-style__option--checked' : ''} ${
            disabled ? 'dryer-style__option--disabled' : ''
          }`}
        >
          <input
            type="radio"
            name={name}
            value={optionValue}
            checked={checked}
            disabled={disabled}
            onChange={() => onChange(optionValue)}
            className="dryer-style__radio"
          />
          <span className="dryer-style__head">
            <span className="dryer-style__icon" aria-hidden="true">
              <Icon size={18} />
            </span>
            <span className="dryer-style__title">{t(title)}</span>
          </span>
          <span className="dryer-style__summary">{t(summary)}</span>
          <ul className="dryer-style__details">
            {details.map((line) => (
              <li key={line}>{t(line)}</li>
            ))}
          </ul>
        </label>
      );
    })}
  </div>
);

export default DryerStyleChoice;
