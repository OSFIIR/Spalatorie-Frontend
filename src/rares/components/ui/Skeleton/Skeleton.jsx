/**
 * @fileoverview Piesele de bază pentru încărcarea de tip „skeleton”.
 *
 * IDEEA
 * Cât vin datele, nu arătăm un ecran generic, ci pagina adevărată: aceleași carduri, titluri și
 * butoane, cu aceleași clase CSS. Doar locurile unde va apărea o informație de la server
 * (un nume, un număr, o oră) sunt înlocuite cu un bloc gri care pâlpâie ușor. Când sosesc datele,
 * blocurile gri devin text, iar pagina nu „sare”, pentru că totul era deja la locul lui.
 *
 * Textele fixe (titluri de secțiuni, etichete) se văd imediat: nu depind de server.
 *
 * PIESELE DIN ACEST FIȘIER
 * - `Skeleton` — un bloc gri cu mărimea dată (o linie de text, un buton, un cerc);
 * - `Val` — pune un bloc gri în locul unei valori cât `loading` e adevărat, altfel arată valoarea;
 * - `SkeletonStatus` — anunță cititoarele de ecran „Se încarcă...” (blocurile gri sunt ascunse pentru ele).
 *
 * Formele fiecărei pagini (cardul de mașină, rândurile din orar, cardurile din admin) stau lângă
 * componenta pe care o imită, ca atunci când se schimbă cardul să se vadă imediat și skeletonul lui.
 */
import { t } from '@rares/i18n/i18n';
import './Skeleton.scss';

/**
 * Un bloc gri care pâlpâie ușor. Mărimea vine din props, ca să imite elementul real.
 *
 * @param {{
 *   width?: string,
 *   height?: string,
 *   radius?: string,
 *   inline?: boolean,
 *   className?: string,
 * }} props `width`/`height`/`radius` sunt valori CSS (ex. `'40%'`, `'1rem'`).
 *   `inline` = stă în rând cu textul (ex. în locul unui număr dintr-o propoziție).
 * @returns {import('react').JSX.Element}
 */
export function Skeleton({ width, height, radius, inline = false, className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`skeleton ${inline ? 'skeleton--inline' : ''} ${className}`}
      style={{ width, height, borderRadius: radius }}
    />
  );
}

/**
 * O valoare care poate să nu fi venit încă de la server.
 *
 * Exemplu: `<Val loading={usersLoading} width="1.5rem">{users.length}</Val>` arată un bloc gri
 * cât se încarcă utilizatorii, apoi numărul. Așa putem folosi componenta reală și în timpul încărcării.
 *
 * @param {{ loading: boolean, width?: string, height?: string, children?: import('react').ReactNode }} props
 * @returns {import('react').JSX.Element}
 */
export function Val({ loading, width = '2rem', height = '0.9em', children }) {
  if (!loading) return <>{children}</>;
  return <Skeleton inline width={width} height={height} />;
}

/**
 * Textul „Se încarcă...” pentru cititoarele de ecran. Se pune o singură dată pe o zonă gri,
 * nu pe fiecare bloc, ca cititorul să nu repete același anunț de zeci de ori.
 *
 * @returns {import('react').JSX.Element}
 */
export function SkeletonStatus() {
  return (
    <span role="status" className="skeleton-sr">
      {t('Se încarcă...')}
    </span>
  );
}

export default Skeleton;
