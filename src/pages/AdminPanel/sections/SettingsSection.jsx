/**
 * @fileoverview Secțiunea „Setări”, împărțită în patru pagini (alese din meniul din stânga sau, pe
 * telefon, din filele de sus):
 * - „Configurare” (`/admin/setari`): reguli de programare, program, număr de mașini, limite, uscătoare;
 *   are un singur buton „Salvează modificările” pentru toate;
 * - „Datele căminului” (`/admin/setari/camin`): emailul căminului și parola lui;
 * - „Camere” (`/admin/setari/camere`): locurile, intervalele de camere și camerele speciale;
 * - „Regulamente” (`/admin/setari/regulamente`): documentele văzute de studenți.
 * Ultimele trei folosesc `CaminDetailsCard` cu `part` diferit; fiecare pagină se salvează separat.
 */
import { useEffect, useRef } from 'react';
import DryerStyleChoice from '@/components/forms/DryerStyleChoice/DryerStyleChoice';
import MachineIcon from '@/components/machines/MachineIcon/MachineIcon';
import ToggleSwitch from '@/components/forms/ToggleSwitch/ToggleSwitch';
import { MAX_MACHINES, features } from '@/config/features';
import { DRYER_STYLES, SLOT_MINUTES, formatClock, formatDuration } from '@/models/settingsModel';
import { FiCalendar, FiClock, FiMinus, FiPlus } from 'react-icons/fi';
import CaminDetailsCard from '../cards/CaminDetailsCard';
import SpecialRoomsCard from '../cards/SpecialRoomsCard';
import RoomsMapCard from '../cards/RoomsMapCard';
import { CLOSE_OPTIONS, OPEN_OPTIONS } from '../adminHelpers';
import { t } from '@/i18n/i18n';
import SaveError from '@/components/ui/SaveError/SaveError';
// Comutatorul de design e comun ambelor interfețe, deci e importat din `src/` (`@/`).
import DesignSwitchCard from '@/designSwitch/DesignSwitchCard';

/**
 * @param {{ admin: object }} props Starea și acțiunile panoului, adunate în `AdminPanel.jsx`.
 * @returns {import('react').JSX.Element}
 */
export default function SettingsSection({ admin }) {
  const {
    activeDraft,
    activeDryerCount,
    activeWasherCount,
    dirty,
    selectSection,
    settingsTab,
    settingsTabTitles,
    error,
    handleSave,
    handleToggleBlockPast,
    maxDateLabel,
    patch,
    saved,
    saving,
    setDryerCountDraft,
    setWasherCountDraft,
    totalSlots,
  } = admin;
  const dryerStyleChanged = activeDraft.dryerStyle !== saved.dryerStyle;
  const firstComeWithDryers = activeDryerCount > 0 && activeDraft.dryerStyle === DRYER_STYLES.FIRST_COME;

  // Fila paginii deschise e adusă în ecran dacă filele nu încap pe un rând (ex. „Regulamente”, ultima,
  // pe un telefon îngust). Derulăm DOAR bara de file, pe orizontală, și doar când se schimbă pagina:
  // `scrollIntoView` (chemat la fiecare randare) muta toată pagina sus la orice modificare dintr-un câmp.
  const tabsRef = useRef(null);
  useEffect(() => {
    const nav = tabsRef.current;
    const active = nav?.querySelector('.adm__settings-tab--active');
    if (!nav || !active) return;
    const left = active.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
    const right = left + active.offsetWidth;
    if (left < nav.scrollLeft) nav.scrollLeft = left;
    else if (right > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = right - nav.clientWidth;
  }, [settingsTab]);

  return (
    <>
      <div className="adm__content">
        {/* Pe telefon meniul din stânga nu se vede: paginile din „Setări” apar ca file deasupra conținutului. */}
        <nav
          ref={tabsRef}
          className="adm__settings-tabs"
          aria-label={t('Paginile din setări')}
          data-tutorial="admin-settings-tabs"
        >
          {Object.keys(settingsTabTitles).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => selectSection('settings', tab)}
              className={`adm__settings-tab ${settingsTab === tab ? 'adm__settings-tab--active' : ''}`}
              aria-current={settingsTab === tab ? 'page' : undefined}
            >
              {t(settingsTabTitles[tab])}
            </button>
          ))}
        </nav>

        {settingsTab === 'config' && (
          <>
            <div className="adm__settings-grid">
              {/* Card 1: Reguli generale de disponibilitate */}
              <section className="adm__panel-card">
                <h3 className="adm__card-heading" data-tutorial="admin-settings-content">
                  {t('Reguli de programare')}
                </h3>
                <p className="adm__card-sub">
                  {features.blockPastSlotsToggle
                    ? t('Controlează fereastra de rezervare în avans și restricțiile orare.')
                    : t('Controlează fereastra de rezervare în avans.')}
                </p>

                {features.blockPastSlotsToggle && (
                  <div className="adm__setting-row">
                    <div className="adm__setting-info">
                      <FiClock size={20} className="adm__setting-icon" />
                      <div>
                        <p className="adm__setting-name">{t('Blocare ore trecute')}</p>
                        <p className="adm__setting-desc">
                          {activeDraft.blockPastSlots
                            ? t('Intervalele din trecut sunt blocate')
                            : t('Se pot selecta și ore din trecut')}
                        </p>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={activeDraft.blockPastSlots}
                      disabled={saving}
                      label={t('Comută blocarea orelor trecute')}
                      onChange={handleToggleBlockPast}
                    />
                  </div>
                )}

                <div className="adm__setting-row">
                  <div className="adm__setting-info">
                    <FiCalendar size={20} className="adm__setting-icon" />
                    <div>
                      <p className="adm__setting-name">{t('Zile maxime în avans')}</p>
                      <p className="adm__setting-desc">{t('Deschis până pe {date}', { date: maxDateLabel })}</p>
                    </div>
                  </div>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    aria-label={t('Zile maxime de programare în avans')}
                    value={activeDraft.maxAdvanceDays}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      patch({
                        maxAdvanceDays: Number.isNaN(val) ? 1 : Math.max(1, Math.min(90, val)),
                      });
                    }}
                    className="adm__number-input"
                  />
                </div>
              </section>

              {/* Card 2: Program de funcționare */}
              <section className="adm__panel-card">
                <h3 className="adm__card-heading">{t('Program de rezervare')}</h3>
                <p className="adm__card-sub">
                  {t('Intervalul orar în care se pot face rezervări, din 30 în 30 de minute.')}
                </p>

                <div className="adm__two-cols">
                  <div className="adm__field">
                    <label htmlFor="admin-open" className="adm__label">
                      {t('DESCHIDERE')}
                    </label>
                    <select
                      id="admin-open"
                      className="adm__select"
                      value={activeDraft.openMinutes}
                      onChange={(e) => patch({ openMinutes: Number(e.target.value) })}
                    >
                      {OPEN_OPTIONS.map((m) => (
                        <option key={m} value={m} disabled={m >= activeDraft.closeMinutes}>
                          {formatClock(m)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="adm__field">
                    <label htmlFor="admin-close" className="adm__label">
                      {t('ÎNCHIDERE')}
                    </label>
                    <select
                      id="admin-close"
                      className="adm__select"
                      value={activeDraft.closeMinutes}
                      onChange={(e) => patch({ closeMinutes: Number(e.target.value) })}
                    >
                      {CLOSE_OPTIONS.map((m) => (
                        <option key={m} value={m} disabled={m <= activeDraft.openMinutes}>
                          {formatClock(m)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <p className="adm__summary-badge">
                  {formatClock(activeDraft.openMinutes)} – {formatClock(activeDraft.closeMinutes)},{' '}
                  <strong>{t('{count} intervale pe zi', { count: totalSlots })}</strong>
                </p>
              </section>

              {/* Card 3: Număr de mașini și uscătoare */}
              <section className="adm__panel-card">
                <h3 className="adm__card-heading">{t('Număr de mașini și uscătoare')}</h3>
                <p className="adm__card-sub">
                  {t('Configurează câte echipamente sunt instalate în spălătoria căminului.')}
                </p>

                <div className="adm__two-cols">
                  <div className="adm__stepper-box">
                    <div className="adm__stepper-head">
                      <MachineIcon type="washer" size={18} />
                      <span>{t('Mașini de spălat')}</span>
                    </div>
                    <div className="adm__stepper">
                      <button
                        type="button"
                        className="adm__step-btn"
                        aria-label={t('Scade numărul de mașini de spălat')}
                        disabled={activeWasherCount <= 1}
                        onClick={() => {
                          setWasherCountDraft(Math.max(1, activeWasherCount - 1));
                        }}
                      >
                        <FiMinus size={18} />
                      </button>
                      <div className="adm__stepper-val" aria-live="polite">
                        <strong>{activeWasherCount}</strong>
                        <span>{activeWasherCount === 1 ? t('mașină') : t('mașini')}</span>
                      </div>
                      <button
                        type="button"
                        className="adm__step-btn"
                        aria-label={t('Crește numărul de mașini de spălat')}
                        disabled={activeWasherCount >= MAX_MACHINES}
                        onClick={() => {
                          setWasherCountDraft(Math.min(MAX_MACHINES, activeWasherCount + 1));
                        }}
                      >
                        <FiPlus size={18} />
                      </button>
                    </div>
                  </div>

                  <div className="adm__stepper-box">
                    <div className="adm__stepper-head">
                      <MachineIcon type="dryer" size={18} />
                      <span>{t('Uscătoare')}</span>
                    </div>
                    <div className="adm__stepper">
                      <button
                        type="button"
                        className="adm__step-btn"
                        aria-label={t('Scade numărul de uscătoare')}
                        disabled={activeDryerCount <= 0}
                        onClick={() => {
                          setDryerCountDraft(Math.max(0, activeDryerCount - 1));
                        }}
                      >
                        <FiMinus size={18} />
                      </button>
                      <div className="adm__stepper-val" aria-live="polite">
                        <strong>{activeDryerCount}</strong>
                        <span>{activeDryerCount === 1 ? t('uscător') : t('uscătoare')}</span>
                      </div>
                      <button
                        type="button"
                        className="adm__step-btn"
                        aria-label={t('Crește numărul de uscătoare')}
                        disabled={activeDryerCount >= MAX_MACHINES}
                        onClick={() => {
                          setDryerCountDraft(Math.min(MAX_MACHINES, activeDryerCount + 1));
                        }}
                      >
                        <FiPlus size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* Card 4: Limită zilnică per utilizator (mașini de spălat și, dacă există, uscătoare) */}
              <section className="adm__panel-card">
                <h3 className="adm__card-heading">{t('Număr maxim de intervale pe zi')}</h3>
                <p className="adm__card-sub">
                  {t(
                    'Câte intervale de {minutes} de minute poate folosi un student într-o zi, separat la mașinile de spălat și la uscătoare.',
                    { minutes: SLOT_MINUTES },
                  )}
                  <span
                    className={`adm__dryer-limit-note${firstComeWithDryers ? ' adm__dryer-limit-note--visible' : ''}`}
                    aria-hidden={!firstComeWithDryers}
                  >
                    {t('La uscătoare, limita e și cea mai lungă durată care se poate alege la „Pornește acum”.')}
                  </span>
                </p>

                <div className={activeDryerCount > 0 ? 'adm__two-cols' : undefined}>
                  <div className="adm__stepper-box">
                    <div className="adm__stepper-head">
                      <MachineIcon type="washer" size={18} />
                      <span>{t('Limită Spălare / Zi')}</span>
                    </div>
                    <div className="adm__stepper">
                      <button
                        type="button"
                        className="adm__step-btn"
                        aria-label={t('Scade numărul maxim de intervale')}
                        disabled={activeDraft.maxSlots <= 1}
                        onClick={() => patch({ maxSlots: activeDraft.maxSlots - 1 })}
                      >
                        <FiMinus size={18} />
                      </button>
                      <div className="adm__stepper-val" aria-live="polite">
                        <strong>{formatDuration(activeDraft.maxSlots * SLOT_MINUTES)}</strong>
                        <span>
                          {activeDraft.maxSlots} {activeDraft.maxSlots === 1 ? 'interval' : 'intervale'} / zi
                        </span>
                      </div>
                      <button
                        type="button"
                        className="adm__step-btn"
                        aria-label={t('Crește numărul maxim de intervale')}
                        disabled={activeDraft.maxSlots >= totalSlots}
                        onClick={() => patch({ maxSlots: activeDraft.maxSlots + 1 })}
                      >
                        <FiPlus size={18} />
                      </button>
                    </div>
                  </div>

                  {/* Uscătoarele au limita lor (`dryerMaxInt` în backend). Fără uscătoare, nu o mai arătăm. */}
                  {activeDryerCount > 0 && (
                    <div className="adm__stepper-box">
                      <div className="adm__stepper-head">
                        <MachineIcon type="dryer" size={18} />
                        <span>{t('Limită Uscare / Zi')}</span>
                      </div>
                      <div className="adm__stepper">
                        <button
                          type="button"
                          className="adm__step-btn"
                          aria-label={t('Scade numărul maxim de intervale la uscătoare')}
                          disabled={activeDraft.maxDryerSlotsPerDay <= 1}
                          onClick={() => patch({ maxDryerSlotsPerDay: activeDraft.maxDryerSlotsPerDay - 1 })}
                        >
                          <FiMinus size={18} />
                        </button>
                        <div className="adm__stepper-val" aria-live="polite">
                          <strong>{formatDuration(activeDraft.maxDryerSlotsPerDay * SLOT_MINUTES)}</strong>
                          <span>
                            {activeDraft.maxDryerSlotsPerDay}{' '}
                            {activeDraft.maxDryerSlotsPerDay === 1 ? 'interval' : 'intervale'} / zi
                          </span>
                        </div>
                        <button
                          type="button"
                          className="adm__step-btn"
                          aria-label={t('Crește numărul maxim de intervale la uscătoare')}
                          disabled={activeDraft.maxDryerSlotsPerDay >= totalSlots}
                          onClick={() => patch({ maxDryerSlotsPerDay: activeDraft.maxDryerSlotsPerDay + 1 })}
                        >
                          <FiPlus size={18} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Card 5: cum se folosesc uscătoarele (cu orar sau primul venit, primul servit) */}
              <section className="adm__panel-card adm__panel-card--wide">
                <h3 className="adm__card-heading">{t('Cum se folosesc uscătoarele')}</h3>
                <p className="adm__card-sub">
                  {t(
                    'Alege dacă studenții rezervă uscătoarele din timp, ca mașinile, sau le pornesc pe loc când le găsesc libere. Mașinile de spălat se rezervă întotdeauna din timp.',
                  )}
                </p>
                <DryerStyleChoice
                  name="admin-dryer-style"
                  value={activeDraft.dryerStyle}
                  onChange={(dryerStyle) => patch({ dryerStyle })}
                  disabled={saving}
                />
                <p
                  className={`adm__note adm__dryer-style-note${dryerStyleChanged ? ' adm__dryer-style-note--visible' : ''}`}
                  aria-hidden={!dryerStyleChanged}
                >
                  {t('Setarea se aplică după salvare. Rezervările deja făcute la uscătoare rămân valabile.')}
                </p>
              </section>
            </div>

            <div className="adm__settings-footer">
              <p className="adm__note">
                {t(
                  'Rezervările deja făcute rămân. Cele care ies din noul program se anulează, iar dacă scazi limita de intervale, studenții care o depășesc nu mai pot rezerva până nu coboară sub ea.',
                )}
              </p>

              <SaveError message={admin.saveError} />

              <div className="adm__settings-actions">
                <button
                  type="button"
                  disabled={!dirty || !!error || saving}
                  onClick={handleSave}
                  className="adm__btn adm__btn--primary"
                >
                  {saving ? t('Se salvează...') : t('Salvează modificările')}
                </button>
              </div>
            </div>

            {/* Comutatorul de design e o preferință doar a acestui browser, nu o setare a căminului: stă
                separat, sub butonul de salvare, ca să nu pară că se salvează împreună cu setările de mai sus. */}
            <DesignSwitchCard />
          </>
        )}

        {/* Celelalte pagini: fiecare parte a datelor căminului, cu butonul ei de salvare. */}
        {settingsTab !== 'config' && (
          <div className="adm__settings-camin">
            <CaminDetailsCard part={settingsTab} />
            {settingsTab === 'rooms' && (
              <>
                <SpecialRoomsCard />
                {/* Ultimul card: cine stă în fiecare cameră. */}
                <RoomsMapCard admin={admin} />
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
