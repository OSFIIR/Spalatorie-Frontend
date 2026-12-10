/**
 * @fileoverview Comutator pornit/oprit (ca pe telefon).
 *
 * Componentă controlată: nu ține singură starea, ci primește `checked` și anunță click-ul prin `onChange`.
 * Părintele decide noua valoare, de obicei după ce serverul a confirmat schimbarea.
 * `role="switch"` + `aria-checked` le spun cititoarelor de ecran ce este și dacă e pornit.
 */

/**
 * @param {object} props
 * @param {boolean} props.checked
 * @param {() => void} props.onChange
 * @param {boolean} [props.disabled]
 * @param {string} props.label Textul citit de cititoarele de ecran.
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
      className={`sa-toggle ${checked ? 'sa-toggle--on' : ''}`}
    >
      <span className="sa-toggle__thumb" />
    </button>
  );
}
