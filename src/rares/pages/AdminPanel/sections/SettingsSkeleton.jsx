/**
 * @fileoverview Secțiunea „Setări” din admin cât se încarcă setările căminului.
 *
 * DE CE NU ARĂTĂM FORMULARUL REAL: câmpurile lui pornesc de la valorile salvate pe server.
 * Dacă l-am afișa înainte să vină acele valori, adminul ar vedea (și ar putea modifica)
 * niște valori implicite care nu sunt ale căminului lui. Așa că arătăm doar forma lui.
 *
 * CUM: aceleași carduri (`adm__panel-card`) în aceeași grilă (`adm__settings-grid`), cu
 * titlurile reale (sunt text fix, deci apar imediat). În locul câmpurilor stau blocuri gri
 * cât un câmp real; cardul despre uscătoare e lat (`--wide`), ca în pagina reală.
 */
import { Skeleton, SkeletonStatus } from '@rares/components/ui/Skeleton/Skeleton';
import { t } from '@rares/i18n/i18n';

/** Titlul fiecărui card și câte câmpuri are, în ordinea din `SettingsSection`. */
const CARDS = [
  { title: 'Reguli de programare', fields: 2 },
  { title: 'Program de rezervare', fields: 2 },
  { title: 'Număr de mașini și uscătoare', fields: 2 },
  { title: 'Număr maxim de intervale pe zi', fields: 2 },
  { title: 'Cum se folosesc uscătoarele', fields: 1, wide: true },
];

/**
 * @returns {import('react').JSX.Element}
 */
export default function SettingsSkeleton() {
  return (
    <div className="adm__content">
      <SkeletonStatus />
      <div className="adm__settings-grid">
        {CARDS.map((card) => (
          <section
            key={card.title}
            className={`adm__panel-card ${card.wide ? 'adm__panel-card--wide' : ''}`}
            aria-hidden="true"
          >
            {/* Titlul e tradus aici, la afișare (nu sus, în listă), ca să urmeze limba aleasă. */}
            <h3
              className="adm__card-heading"
              data-tutorial={card.title === 'Reguli de programare' ? 'admin-settings-content' : undefined}
            >
              {t(card.title)}
            </h3>
            <p className="adm__card-sub">
              <Skeleton width="80%" height="0.85em" />
            </p>
            {Array.from({ length: card.fields }, (_, i) => (
              <Skeleton key={i} height="2.75rem" radius="0.75rem" className="adm__settings-skeleton-field" />
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
