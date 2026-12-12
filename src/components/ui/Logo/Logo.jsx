/**
 * @fileoverview Logo-ul OSFIIR.
 *
 * TRUC CSS: logo-ul nu e pus ca imagine colorată, ci ca „mască” (`mask-image`). Forma vine din SVG-ul
 * din `public/favicon.svg`, iar culoarea din textul din jur (`currentColor`), deci logo-ul e închis
 * pe temă luminoasă și deschis pe temă întunecată, fără două fișiere. Adresa SVG-ului e scrisă direct
 * în `Logo.scss` (`url('/favicon.svg')`); Vite o completează singur dacă aplicația nu stă la rădăcina site-ului.
 */
import './Logo.scss';

/**
 * @param {{ className?: string }} props `className` stabilește înălțimea; lățimea urmează proporția logo-ului.
 */
const Logo = ({ className = '' }) => (
  <span
    aria-hidden="true"
    className={`logo ${className}`}
  />
);

export default Logo;
