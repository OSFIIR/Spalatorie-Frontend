/**
 * @fileoverview Comutator pornit/oprit (ca pe telefon), folosit în panoul de admin.
 *
 * E o componentă controlată: nu ține singură starea. Primește `checked` de la părinte și îl anunță prin
 * `onChange` când e apăsat; părintele decide noua valoare (de obicei după ce serverul a confirmat).
 *
 * Accesibilitate: `role="switch"` și `aria-checked` le spun cititoarelor de ecran că e un comutator și
 * dacă e pornit. `label` e textul citit, pentru că vizual comutatorul nu are text.
 */
import './ToggleSwitch.scss';

/**
 * @param {object} props
 * @param {boolean} props.checked Pornit (verde) sau oprit.
 * @param {() => void} props.onChange Chemată la click.
 * @param {boolean} [props.disabled] Blocat (ex. cât timp se salvează).
 * @param {string} props.label Descrierea pentru cititoarele de ecran.
 */
export default function ToggleSwitch({ checked, onChange, disabled, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`toggle-switch ${checked ? 'toggle-switch--on' : ''}`}
    >
      <span className={`toggle-switch__thumb ${checked ? 'toggle-switch__thumb--on' : ''}`} />
    </button>
  );
}
