/**
 * @fileoverview Cadranul unei mașini: un hublou desenat în SVG, care arată dintr-o privire starea aparatului.
 *
 * DE CE UN CADRAN?
 * Pe pagina principală, studentul vrea să afle un singur lucru: „e liberă mașina acum, și dacă nu, cât mai
 * durează?”. Cadranul imită hubloul și programatorul unei mașini de spălat:
 * - liber: un hublou gol, cu iconița aparatului în mijloc și un inel verde subțire;
 * - în utilizare: un inel albastru care se golește pe măsură ce trece timpul (semnătura aplicației: „inelul de
 *   timp rămas”), cu minutele rămase în mijloc;
 * - mentenanță sau oprit: inel întrerupt, gri sau chihlimbar.
 *
 * CUM SE DESENEAZĂ INELUL
 * Un cerc SVG cu `stroke-dasharray` egal cu circumferința lui. `stroke-dashoffset` „ascunde” o parte din linie:
 * cu offset 0 inelul e plin, cu offset egal cu circumferința e gol. Rotim cercul cu -90°, ca inelul să pornească
 * de sus, ca acele unui ceas.
 */
import MachineIcon from '@/components/MachineIcon/MachineIcon';
import { formatCountdown } from '@/models/startNowModel';

/** Raza inelului de timp, în unitățile SVG-ului (desenul are 120 × 120). */
const R = 52;
const CIRC = 2 * Math.PI * R;

/**
 * @param {object} props
 * @param {'free' | 'busy' | 'maintenance' | 'off'} props.state Starea aparatului.
 * @param {'washer' | 'dryer'} props.type Tipul, pentru iconița din mijloc.
 * @param {number} [props.secondsLeft] Secunde rămase din programarea curentă (doar la `busy`).
 * @param {number} [props.totalSeconds] Durata totală a programării curente, ca să știm cât din inel e plin.
 * @returns {import('react').JSX.Element}
 */
const MachineDial = ({ state, type, secondsLeft = 0, totalSeconds = 0 }) => {
  const fraction = state === 'busy' && totalSeconds > 0 ? Math.min(1, Math.max(0, secondsLeft / totalSeconds)) : 1;
  const minutesLeft = Math.max(1, Math.ceil(secondsLeft / 60));

  return (
    <div className={`machine-dial machine-dial--${state}`} aria-hidden="true">
      <svg viewBox="0 0 120 120" className="machine-dial__svg">
        {/* rama hubloului */}
        <circle cx="60" cy="60" r="58" className="machine-dial__bezel" />
        {/* geamul */}
        <circle cx="60" cy="60" r="44" className="machine-dial__glass" />
        {/* reflexia de pe geam: un arc subțire, sus în stânga */}
        <path d="M 30 46 A 34 34 0 0 1 46 30" className="machine-dial__glint" />
        {/* pista inelului de timp */}
        <circle cx="60" cy="60" r={R} className="machine-dial__track" />
        {/* inelul: plin la liber, se golește în timpul programării */}
        <circle
          cx="60"
          cy="60"
          r={R}
          className="machine-dial__ring"
          strokeDasharray={CIRC}
          strokeDashoffset={CIRC * (1 - fraction)}
          transform="rotate(-90 60 60)"
        />
      </svg>

      <div className="machine-dial__center">
        {state === 'busy' ? (
          <>
            <span className="machine-dial__time">{formatCountdown(secondsLeft)}</span>
            <span className="machine-dial__unit">{minutesLeft === 1 ? 'sub un minut' : 'rămase'}</span>
          </>
        ) : (
          <MachineIcon type={type} size={26} className="machine-dial__icon" />
        )}
      </div>
    </div>
  );
};

export default MachineDial;
