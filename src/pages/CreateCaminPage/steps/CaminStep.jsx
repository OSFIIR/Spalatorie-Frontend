/**
 * @fileoverview Pasul 2: căminul și regulile de rezervare (program, mașini, limite).
 *
 * Toate valorile pot fi schimbate ulterior din panoul de admin, deci aici e suficientă o primă variantă.
 */
import FormField from '@/components/FormField/FormField';
import { CAMINE } from '@/config/env';
import { MAX_MACHINES } from '@/config/features';

/**
 * @param {{ form: import('./AdminStep').StepForm }} props
 */
export default function CaminStep({ form }) {
  const { values, errors, change, disabled } = form;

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
        {errors.caminName && <p className="form-field__error">{errors.caminName}</p>}
      </div>

      <h3 className="create-camin__subtitle">Programul spălătoriei</h3>
      <div className="create-camin__row">
        <FormField label="Deschidere" type="time" step="1800" value={values.startTime} onChange={change('startTime')} disabled={disabled} error={errors.startTime} />
        <FormField label="Închidere" type="time" step="1800" value={values.endTime} onChange={change('endTime')} disabled={disabled} error={errors.endTime} />
      </div>
      <p className="form-field__hint">Rezervările se fac pe intervale de 30 de minute, doar în acest program.</p>

      <h3 className="create-camin__subtitle">Aparate</h3>
      <div className="create-camin__row">
        {numberField('nrMasini', 'Mașini de spălat', `Între 1 și ${MAX_MACHINES}.`)}
        {numberField('nrUscatoare', 'Uscătoare', `Între 0 și ${MAX_MACHINES}.`)}
      </div>

      <h3 className="create-camin__subtitle">Limite</h3>
      <div className="create-camin__row">
        {numberField('intervaleMax', 'Intervale pe zi / student', 'Doar la mașinile de spălat; uscătoarele nu au limită. 4 intervale = 2 ore.')}
        {numberField('nrMaxZile', 'Zile în avans', 'Cu câte zile înainte se poate rezerva.')}
      </div>
    </>
  );
}
