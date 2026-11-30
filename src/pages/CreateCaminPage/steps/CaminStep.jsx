/**
 * @fileoverview Pasul 2: căminul și regulile de rezervare (program, aparate, cum se folosesc uscătoarele, limite).
 *
 * Pasul e împărțit în secțiuni mici, fiecare cu o explicație scurtă, ca adminul să înțeleagă ce efect are fiecare
 * valoare asupra studenților. Toate valorile pot fi schimbate ulterior din panoul de admin („Setări”), deci aici
 * e suficientă o primă variantă.
 */
import FormField from '@/components/FormField/FormField';
import DryerStyleChoice from '@/components/DryerStyleChoice/DryerStyleChoice';
import { CAMINE } from '@/config/env';
import { MAX_MACHINES } from '@/config/features';
import { DRYER_STYLES } from '@/models/settingsModel';

/**
 * @param {{ form: import('./AdminStep').StepForm }} props
 */
export default function CaminStep({ form }) {
  const { values, errors, change, set, disabled } = form;
  const firstCome = values.dryerStyle === DRYER_STYLES.FIRST_COME;
  const noDryers = Number(values.nrUscatoare) === 0;

  /**
   * Un câmp numeric (ca să nu repetăm același JSX de mai multe ori).
   *
   * @param {string} key
   * @param {string} label
   * @param {string} [hint]
   */
  const numberField = (key, label, hint) => (
    <FormField
      label={label}
      type="number"
      inputMode="numeric"
      min="0"
      value={values[key]}
      onChange={change(key)}
      disabled={disabled}
      error={errors[key]}
      hint={hint}
    />
  );

  return (
    <>
      <div className="form-field">
        <label htmlFor="create-camin-name" className="form-field__label">Căminul</label>
        <select
          id="create-camin-name"
          className={`form-field__input ${errors.caminName ? 'form-field__input--invalid' : ''}`}
          value={values.caminName}
          onChange={change('caminName')}
          disabled={disabled}
        >
          <option value="">Alege căminul</option>
          {CAMINE.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {errors.caminName ? (
          <p className="form-field__error">{errors.caminName}</p>
        ) : (
          <p className="form-field__hint">Fiecare cămin poate fi înregistrat o singură dată. Tu devii primul lui administrator.</p>
        )}
      </div>

      <h3 className="create-camin__subtitle">Programul spălătoriei</h3>
      <p className="create-camin__note">
        Orele în care spălătoria poate fi folosită. Ziua e împărțită în intervale de 30 de minute (de ex. 08:00–08:30),
        iar studenții pot rezerva doar intervale din acest program.
      </p>
      <div className="create-camin__row">
        <FormField label="Deschidere" type="time" step="1800" value={values.startTime} onChange={change('startTime')} disabled={disabled} error={errors.startTime} hint="Ora la care începe primul interval." />
        <FormField label="Închidere" type="time" step="1800" value={values.endTime} onChange={change('endTime')} disabled={disabled} error={errors.endTime} hint="Ora la care se termină ultimul interval." />
      </div>

      <h3 className="create-camin__subtitle">Aparate</h3>
      <p className="create-camin__note">
        Câte mașini de spălat și câte uscătoare are spălătoria. Fiecare apare în aplicație cu numele lui
        (Mașina 1, Uscător 1…). Dacă se adaugă sau se strică un aparat, schimbi numărul din panoul de admin.
      </p>
      <div className="create-camin__row">
        {numberField('nrMasini', 'Mașini de spălat', `Între 1 și ${MAX_MACHINES}.`)}
        {numberField('nrUscatoare', 'Uscătoare', `Între 0 și ${MAX_MACHINES}. 0 = spălătoria nu are uscătoare.`)}
      </div>

      <h3 className="create-camin__subtitle">Cum se folosesc uscătoarele</h3>
      <p className="create-camin__note">
        {noDryers
          ? 'Ai pus 0 uscătoare, deci alegerea de mai jos nu contează acum. O poți schimba oricând din setări, dacă adaugi uscătoare.'
          : 'Alege dacă uscătoarele se rezervă din timp, ca mașinile, sau se folosesc pe loc, de cine le găsește libere. Mașinile de spălat se rezervă întotdeauna din timp.'}
      </p>
      <DryerStyleChoice
        name="create-dryer-style"
        value={values.dryerStyle}
        onChange={(dryerStyle) => set({ dryerStyle })}
        disabled={disabled}
      />

      <h3 className="create-camin__subtitle">Limite</h3>
      <p className="create-camin__note">
        Limitele împiedică un singur student să ocupe mașinile toată ziua și stabilesc cât de departe în viitor
        se poate rezerva.
      </p>
      <div className="create-camin__row">
        {numberField(
          'intervaleMax',
          'Intervale pe zi / student',
          firstCome
            ? 'Câte intervale de 30 min poate rezerva un student într-o zi, la mașinile de spălat. 4 intervale = 2 ore.'
            : 'Câte intervale de 30 min poate rezerva un student într-o zi, la mașinile de spălat. Uscătoarele nu au limită. 4 intervale = 2 ore.'
        )}
        {numberField('nrMaxZile', 'Zile în avans', 'De ex. 7: azi se poate rezerva până peste o săptămână. Rezervările mai îndepărtate sunt refuzate.')}
      </div>
    </>
  );
}
