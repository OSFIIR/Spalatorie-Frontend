/**
 * @fileoverview Tab-uri de tip „pastilă” (ex. „Mașini | Rezervările mele”).
 *
 * Componentă controlată: primește tab-ul activ (`value`) și anunță schimbarea (`onChange`).
 * Rolurile ARIA (`tablist`, `tab`, `aria-selected`) le spun cititoarelor de ecran pentru nevăzători
 * că e un grup de tab-uri și care e selectat.
 */
import './SegmentedTabs.scss';
import { t } from '@rares/i18n/i18n';

/**
 * @param {object} props
 * @param {Array<{ value: string, label: string, badge?: number }>} props.options Tab-urile; `badge` afișează un număr.
 * @param {string} props.value Valoarea tab-ului activ.
 * @param {(value: string) => void} props.onChange
 * @param {string} props.label Descrierea grupului, pentru cititoarele de ecran.
 * @param {string} [props.dataTutorial] Identificator stabil pentru tutoriale.
 */
const SegmentedTabs = ({ options, value, onChange, label, dataTutorial }) => (
  <div role="tablist" aria-label={label} className="segmented-tabs" data-tutorial={dataTutorial}>
    {options.map((opt) => {
      const active = opt.value === value;
      return (
        <button
          key={opt.value}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(opt.value)}
          className={`segmented-tabs__tab ${active ? 'segmented-tabs__tab--active' : ''}`}
        >
          {t(opt.label)}
          {opt.badge > 0 && (
            <span className={`segmented-tabs__badge ${active ? 'segmented-tabs__badge--active' : ''}`}>
              {opt.badge}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

export default SegmentedTabs;
