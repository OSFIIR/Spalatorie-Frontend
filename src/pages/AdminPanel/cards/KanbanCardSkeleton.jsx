/**
 * @fileoverview Cardurile gri din coloanele panoului de admin, cât se încarcă listele.
 *
 * DE CE: o coloană goală sau textul „Nicio programare” ar fi o minciună cât timp datele încă
 * vin de la server. În locul lor arătăm carduri gri cu exact forma cardurilor reale
 * (`BookingCard` și `UserCard`), ca adminul să vadă unde vor apărea și pagina să nu „sară”.
 *
 * CUM: folosim aceleași clase CSS (`adm__kcard`, `adm__kcard-top`, `adm__kcard-meta` ...), deci
 * cardul gri are aceleași margini, colțuri și culoarea coloanei. Doar textele care vin de pe
 * server (numele mașinii, ora, emailul) și butoanele devin blocuri `Skeleton`.
 */
import { features } from '@/config/features';
import { Skeleton, SkeletonStatus } from '@/components/ui/Skeleton/Skeleton';

/**
 * Forma unui `BookingCard`: titlu, etichetă, dată, descrierea cu ora, durata și butoanele.
 *
 * @param {{ accentClass?: string }} props Culoarea coloanei (ex. `adm__kcard--purple`).
 * @returns {import('react').JSX.Element}
 */
export const BookingCardSkeleton = ({ accentClass = 'adm__kcard--cyan' }) => (
  <article className={`adm__kcard ${accentClass}`} aria-hidden="true">
    <div className="adm__kcard-top">
      <div>
        <h4 className="adm__kcard-title">
          <Skeleton width="6rem" height="1em" />
        </h4>
        <div className="adm__kcard-tags">
          <Skeleton width="5.5rem" height="1.25rem" radius="9999px" />
        </div>
      </div>
      <Skeleton width="4.5rem" height="0.8em" />
    </div>

    <p className="adm__kcard-desc">
      <Skeleton width="100%" height="0.9em" />
      <Skeleton width="65%" height="0.9em" className="adm__kcard-skeleton-line" />
    </p>

    <div className="adm__kcard-meta">
      <Skeleton width="3.5rem" height="0.9em" />
    </div>

    {/* Butoanele apar doar dacă funcția de anulare e pornită, exact ca la cardul real. */}
    {features.adminCancelBooking && (
      <div className="adm__kcard-actions">
        <Skeleton height="2.25rem" radius="0.625rem" />
        <div className="adm__kcard-btns">
          <Skeleton width="5rem" height="2rem" radius="0.625rem" />
          <Skeleton width="5rem" height="2rem" radius="0.625rem" />
        </div>
      </div>
    )}
  </article>
);

/**
 * Forma unui `UserCard`: nume, etichetă, email și cameră, apoi rândul de butoane.
 *
 * @param {{ accentClass?: string }} props Culoarea coloanei.
 * @returns {import('react').JSX.Element}
 */
export const UserCardSkeleton = ({ accentClass = 'adm__kcard--cyan' }) => (
  <article className={`adm__kcard ${accentClass}`} aria-hidden="true">
    <div className="adm__kcard-top">
      <div>
        <h4 className="adm__kcard-title">
          <Skeleton width="8rem" height="1em" />
        </h4>
        <Skeleton width="6rem" height="1.25rem" radius="9999px" />
      </div>
    </div>

    <div className="adm__kcard-meta">
      <Skeleton width="10rem" height="0.85em" />
      <Skeleton width="4rem" height="0.85em" />
    </div>

    {/* Aceeași bară ca la cardul real: acțiunea principală, grupul secundar, ștergerea în dreapta. */}
    <div className="adm__uactions">
      <Skeleton height="2rem" radius="0.55rem" className="adm__uaction--primary" />
      <Skeleton width="2rem" height="2rem" radius="0.55rem" className="adm__uaction--icon" />
      <Skeleton height="2rem" radius="0.6rem" className="adm__uaction-group" />
    </div>
  </article>
);

/**
 * Forma cardului unei mașini din secțiunea „Mașini & Mentenanță”: iconița în cerc, numele,
 * eticheta (spălat / uscat) și o descriere scurtă.
 *
 * @param {{ accentClass?: string }} props Culoarea coloanei.
 * @returns {import('react').JSX.Element}
 */
export const MachineCardSkeleton = ({ accentClass = 'adm__kcard--mint' }) => (
  <article className={`adm__kcard ${accentClass}`} aria-hidden="true">
    <div className="adm__kcard-top">
      <div className="adm__kcard-machine-head">
        {/* Cercul iconiței rămâne gol: nu știm încă dacă e mașină de spălat sau uscător. */}
        <span className="adm__kcard-icon" />
        <div>
          <h4 className="adm__kcard-title">
            <Skeleton width="5.5rem" height="1em" />
          </h4>
          <Skeleton width="6rem" height="1.25rem" radius="9999px" />
        </div>
      </div>
    </div>
    <p className="adm__kcard-desc">
      <Skeleton width="90%" height="0.9em" />
    </p>
  </article>
);

/** Ce card gri folosește fiecare `kind`. */
const CARD_BY_KIND = {
  booking: BookingCardSkeleton,
  user: UserCardSkeleton,
  machine: MachineCardSkeleton,
};

/**
 * Ce arată o coloană (sau o listă) când nu are carduri de afișat.
 *
 * - cât se încarcă (`loading`): `count` carduri gri de tipul `kind`;
 * - după încărcare: textul primit ca `children` („Nicio programare viitoare.” ...).
 *
 * Exemplu:
 * ```jsx
 * {list.length === 0 ? (
 *   <KanbanPlaceholder loading={bookingsLoading} kind="booking" accentClass="adm__kcard--purple">
 *     {t('Nicio programare viitoare.')}
 *   </KanbanPlaceholder>
 * ) : list.map(renderBookingCard)}
 * ```
 *
 * @param {object} props
 * @param {boolean} props.loading Dacă datele încă vin de la server.
 * @param {'booking' | 'user' | 'machine'} [props.kind='booking'] Ce fel de card imităm.
 * @param {string} [props.accentClass] Culoarea coloanei, aceeași ca la cardurile reale.
 * @param {number} [props.count=2] Câte carduri gri să arate.
 * @param {import('react').ReactNode} props.children Textul pentru lista goală.
 * @returns {import('react').JSX.Element}
 */
export function KanbanPlaceholder({ loading, kind = 'booking', accentClass, count = 2, children }) {
  if (!loading) return <div className="adm__kanban-empty">{children}</div>;
  const Card = CARD_BY_KIND[kind];
  return (
    <>
      <SkeletonStatus />
      {Array.from({ length: count }, (_, i) => (
        <Card key={i} accentClass={accentClass} />
      ))}
    </>
  );
}
