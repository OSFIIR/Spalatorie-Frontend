/**
 * @fileoverview Cardul din admin (Setări → Configurare) care schimbă designul aplicației.
 *
 * Același fișier e folosit de ambele interfețe. Folosește doar clase pe care le au amândouă
 * (`adm__panel-card`, `adm__settings-tab` etc.), deci arată în stilul interfeței în care e deschis.
 * Schimbarea e doar în browserul tău: nu se salvează pe server și nu îi afectează pe alți utilizatori.
 */
import { DESIGNS, getDesign, setDesign } from './designSwitch';

/** @returns {import('react').JSX.Element} */
const DesignSwitchCard = () => {
  const current = getDesign();

  return (
    <section className="adm__panel-card">
      <h3 className="adm__card-heading">Design interfață</h3>
      <p className="adm__card-sub">
        Alege aspectul aplicației. Se aplică doar în acest browser, iar pagina se reîncarcă.
      </p>
      {/* `role="radiogroup"` + `aria-checked`: cititorul de ecran anunță că e o alegere între variante. */}
      {/* `alignSelf: 'flex-start'`: cele două butoane ocupă doar cât le trebuie, nu toată lățimea cardului. */}
      <div
        className="adm__settings-tabs"
        role="radiogroup"
        aria-label="Design interfață"
        style={{ display: 'flex', alignSelf: 'flex-start' }}
      >
        {DESIGNS.map((design) => (
          <button
            key={design.id}
            type="button"
            role="radio"
            aria-checked={current === design.id}
            onClick={() => setDesign(design.id)}
            className={`adm__settings-tab ${current === design.id ? 'adm__settings-tab--active' : ''}`}
          >
            {design.label}
          </button>
        ))}
      </div>
    </section>
  );
};

export default DesignSwitchCard;
