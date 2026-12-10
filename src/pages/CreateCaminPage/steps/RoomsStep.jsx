/**
 * @fileoverview Pasul 4: camerele căminului și câte locuri are fiecare.
 *
 * Studenții se pot înregistra doar într-o cameră din aceste intervale, iar într-o cameră pot fi cel mult
 * „locuri pe cameră” studenți. Sub intervale afișăm lista tuturor camerelor rezultate, ca adminul să vadă
 * imediat dacă a greșit un interval (ex. a scris 10–1 sau a uitat un etaj).
 */
import { useMemo } from 'react';
import { FiPlus, FiX } from 'react-icons/fi';
import FormField from '@/components/FormField/FormField';
import { roomsFromRanges, toInt } from '../createCaminModel';
import { t } from '@/i18n/i18n';

/**
 * @param {{ form: import('./AdminStep').StepForm }} props
 */
export default function RoomsStep({ form }) {
  const { values, errors, set, disabled } = form;

  /** Toate camerele din intervale; se recalculează doar când se schimbă intervalele. */
  const rooms = useMemo(() => roomsFromRanges(values.camere), [values.camere]);
  const seats = toInt(values.nrLocCamera);
  const adminRoom = Number(values.room);

  /**
   * Modifică un capăt al unui interval.
   *
   * @param {number} index
   * @param {'cameraStart' | 'cameraEnd'} key
   */
  const changeRange = (index, key) => (e) =>
    set({ camere: values.camere.map((c, i) => (i === index ? { ...c, [key]: e.target.value } : c)) });

  return (
    <>
      <p className="create-camin__lead">
        {t('Scrie camerele pe intervale. De exemplu, parterul')} <em>1–20</em> {t('și etajul 1')} <em>101–120</em>.{' '}
        {t('Studenții își vor putea face cont doar într-una dintre aceste camere.')}
      </p>

      <FormField
        label={t('Locuri într-o cameră')}
        type="number"
        inputMode="numeric"
        min="1"
        value={values.nrLocCamera}
        onChange={(e) => set({ nrLocCamera: e.target.value })}
        disabled={disabled}
        error={errors.nrLocCamera}
        hint={t('Câți studenți pot avea cont în aceeași cameră. Poate fi doar mărit ulterior.')}
      />

      <div className="create-camin__ranges">
        <p className="form-field__label">{t('Intervale de camere')}</p>
        {values.camere.map((range, index) => (
          <div key={index} className="create-camin__range">
            <div className="create-camin__row create-camin__row--center">
              <FormField label={t('De la')} inputMode="numeric" value={range.cameraStart} onChange={changeRange(index, 'cameraStart')} disabled={disabled} />
              <span className="create-camin__dash" aria-hidden="true">–</span>
              <FormField label={t('Până la')} inputMode="numeric" value={range.cameraEnd} onChange={changeRange(index, 'cameraEnd')} disabled={disabled} />
              {values.camere.length > 1 && (
                <button
                  type="button"
                  className="create-camin__remove"
                  onClick={() => set({ camere: values.camere.filter((_, i) => i !== index) })}
                  disabled={disabled}
                  aria-label={t('Șterge intervalul')}
                >
                  <FiX size={18} aria-hidden="true" />
                </button>
              )}
            </div>
            {errors.camere?.[index] && <p className="form-field__error">{errors.camere[index]}</p>}
          </div>
        ))}
        <button
          type="button"
          className="auth-page__secondary"
          onClick={() => set({ camere: [...values.camere, { cameraStart: '', cameraEnd: '' }] })}
          disabled={disabled}
        >
          <FiPlus size={16} aria-hidden="true" /> {t('Adaugă interval')}
        </button>
      </div>

      <div className="create-camin__info">
        <div className="create-camin__rooms-head">
          <h3 className="create-camin__info-title">{t('Camerele căminului')}</h3>
          {rooms.length > 0 && (
            <span className="create-camin__rooms-count">
              {rooms.length} {rooms.length === 1 ? t('cameră') : t('camere')}
              {Number.isInteger(seats) && seats > 0 ? t(' · {count} locuri', { count: rooms.length * seats }) : ''}
            </span>
          )}
        </div>
        {rooms.length === 0 ? (
          <p className="create-camin__note">{t('Camerele apar aici pe măsură ce completezi intervalele.')}</p>
        ) : (
          <ul className="create-camin__room-list" aria-label={t('Lista camerelor')}>
            {rooms.map((room) => (
              <li
                key={room}
                className={`create-camin__room ${room === adminRoom ? 'create-camin__room--mine' : ''}`}
                title={room === adminRoom ? 'Camera ta' : undefined}
              >
                {room}
              </li>
            ))}
          </ul>
        )}
        {errors.adminRoomOutside && <p className="form-field__error">{errors.adminRoomOutside}</p>}
      </div>
    </>
  );
}
