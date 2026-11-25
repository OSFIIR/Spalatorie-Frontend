/**
 * @fileoverview Logo-ul OSFIIR.
 *
 * TRUC CSS: logo-ul nu e pus ca imagine colorată, ci ca „mască” (`mask-image`). Forma vine din SVG-ul
 * din `public/favicon.svg`, iar culoarea din textul din jur (`currentColor`), deci logo-ul e închis
 * pe temă luminoasă și deschis pe temă întunecată, fără două fișiere. URL-ul e trimis în CSS prin
 * variabila `--logo-url` (folosind `import.meta.env.BASE_URL`, astfel încât să meargă la orice rută).
 */
import './Logo.scss';

const LOGO_URL = `${import.meta.env.BASE_URL}favicon.svg`;

/**
 * @param {{ className?: string }} props `className` stabilește înălțimea; lățimea urmează proporția logo-ului.
 */
const Logo = ({ className = '' }) => (
  <span
    aria-hidden="true"
    className={`logo ${className}`}
    style={{ '--logo-url': `url("${LOGO_URL}")` }}
  />
);

export default Logo;
