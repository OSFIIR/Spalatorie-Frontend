/**
 * @fileoverview Pasul 2: căminul și regulile de rezervare (program, aparate, cum se folosesc uscătoarele, limite).
 *
 * Pasul e împărțit în secțiuni mici, fiecare cu o explicație scurtă, ca adminul să înțeleagă ce efect are fiecare
 * valoare asupra studenților. Toate valorile pot fi schimbate ulterior din panoul de admin („Setări”), deci aici
 * e suficientă o primă variantă.
 */
import { useEffect, useMemo, useState } from 'react';
import FormField from '@/components/forms/FormField/FormField';
import RoomPicker from '@/components/forms/RoomPicker/RoomPicker';
import DryerStyleChoice from '@/components/forms/DryerStyleChoice/DryerStyleChoice';
import { caminApi } from '@/api/caminApi';
import { CAMINE } from '@/config/env';
import { MAX_MACHINES } from '@/config/features';
import { t } from '@/i18n/i18n';

/**
 * @param {{ form: import('./AdminStep').StepForm }} props
 */
export default function CaminStep({ form }) {
  const { values, errors, change, set, disabled } = form;
  const noDryers = Number(values.nrUscatoare) === 0;
  const [existingCamine, setExistingCamine] = useState([]);
  const [loadingCamine, setLoadingCamine] = useState(true);

  useEffect(() => {
    let active = true;
    caminApi
      .names()
      .then((list) => {
        if (active) setExistingCamine(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (active) setExistingCamine([]);
      })
      .finally(() => {
        if (active) setLoadingCamine(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const availableCamine = useMemo(() => {
    const taken = new Set(existingCamine.map((c) => String(c).trim().toUpperCase()));
    return CAMINE.filter((c) => !taken.has(c.toUpperCase()));
  }, [existingCamine]);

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
      <RoomPicker
        id="create-camin-name"
        label={t('Căminul')}
        value={values.caminName}
        onChange={(val) => set({ caminName: val.toUpperCase() })}
        options={availableCamine}
        loading={loadingCamine}
        disabled={disabled}
        placeholder={t('Scrie sau alege căminul')}
        loadingText={t('Se încarcă căminele...')}
        showAllLabel={t('Arată toate căminele')}
        emptyText={(text) =>
          text ? t('Niciun cămin nu se potrivește cu „{text}”.', { text }) : t('Nu mai există cămine disponibile.')
        }
        error={errors.caminName}
        hint={t('Fiecare cămin poate fi înregistrat o singură dată. Tu devii primul lui administrator.')}
      />

      <h3 className="create-camin__subtitle">{t('Programul spălătoriei')}</h3>
      <p className="create-camin__note">
        {t(
          'Orele în care spălătoria poate fi folosită. Ziua e împărțită în intervale de 30 de minute (de ex. 08:00–08:30), iar studenții pot rezerva doar intervale din acest program.',
        )}
      </p>
      <div className="create-camin__row">
        <FormField
          label={t('Deschidere')}
          type="time"
          step="1800"
          value={values.startTime}
          onChange={change('startTime')}
          disabled={disabled}
          error={errors.startTime}
          hint={t('Ora la care începe primul interval.')}
        />
        <FormField
          label={t('Închidere')}
          type="time"
          step="1800"
          value={values.endTime}
          onChange={change('endTime')}
          disabled={disabled}
          error={errors.endTime}
          hint={t('Ora la care se termină ultimul interval.')}
        />
      </div>

      <h3 className="create-camin__subtitle">{t('Mașini de spălat și uscătoare')}</h3>
      <p className="create-camin__note">
        {t(
          'Câte mașini de spălat și câte uscătoare are spălătoria. Fiecare apare în aplicație cu numele lui (Mașina 1, Uscător 1…). Dacă se adaugă sau se strică o mașină de spălat sau un uscător, schimbi numărul din panoul de admin.',
        )}
      </p>
      <div className="create-camin__row">
        {numberField('nrMasini', t('Mașini de spălat'), t('Între {min} și {max}.', { min: 1, max: MAX_MACHINES }))}
        {numberField(
          'nrUscatoare',
          t('Uscătoare'),
          t('Între 0 și {max}. 0 = spălătoria nu are uscătoare.', { max: MAX_MACHINES }),
        )}
      </div>

      <h3 className="create-camin__subtitle">{t('Cum se folosesc uscătoarele')}</h3>
      <p className="create-camin__note">
        {noDryers
          ? t(
              'Ai pus 0 uscătoare, deci alegerea de mai jos nu contează acum. O poți schimba oricând din setări, dacă adaugi uscătoare.',
            )
          : t(
              'Alege dacă uscătoarele se rezervă din timp, ca mașinile, sau se folosesc pe loc, de cine le găsește libere. Mașinile de spălat se rezervă întotdeauna din timp.',
            )}
      </p>
      <DryerStyleChoice
        name="create-dryer-style"
        value={values.dryerStyle}
        onChange={(dryerStyle) => set({ dryerStyle })}
        disabled={disabled}
      />

      <h3 className="create-camin__subtitle">{t('Limite')}</h3>
      <p className="create-camin__note">
        {t(
          'Limitele împiedică un singur student să ocupe mașinile toată ziua și stabilesc cât de departe în viitor se poate rezerva.',
        )}
      </p>
      <div className="create-camin__row">
        {numberField(
          'intervaleMax',
          t('Intervale pe zi / student'),
          t('Câte intervale de 30 min poate rezerva un student într-o zi, la mașinile de spălat. 4 intervale = 2 ore.'),
        )}
        {!noDryers &&
          numberField(
            'dryerMaxInt',
            t('Intervale pe zi la uscătoare'),
            // Același text pentru ambele moduri de folosire: dacă textul s-ar schimba la alegerea
            // modului de mai sus, câmpul și-ar schimba înălțimea, iar tot ce e dedesubt s-ar mișca.
            t(
              'Câte intervale de 30 min poate folosi un student într-o zi, la uscătoare (rezervate sau pornite pe loc). 6 intervale = 3 ore.',
            ),
          )}
      </div>
      <div className="create-camin__row">
        {numberField(
          'nrMaxZile',
          t('Zile în avans'),
          t('De ex. 7: azi se poate rezerva până peste o săptămână. Rezervările mai îndepărtate sunt refuzate.'),
        )}
      </div>
    </>
  );
}
