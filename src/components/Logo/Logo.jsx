/**
 * @fileoverview Logo-ul OSFIIR.
 *
 * TRUC CSS: logo-ul nu e pus ca imagine colorată, ci ca „mască” (`mask-image`). Forma vine din SVG,
 * iar culoarea din textul din jur (`currentColor`), deci logo-ul e închis pe temă luminoasă și deschis
 * pe temă întunecată, fără două fișiere. URL-ul SVG-ului e trimis în CSS prin variabila `--logo-url`.
 *
 * `import logoUrl from '...svg'`: Vite transformă importul unui fișier într-un URL către el.
 */
import logoUrl from '@/assets/logo.svg';
import './Logo.scss';

/**
 * @param {{ className?: string }} props `className` stabilește înălțimea; lățimea urmează proporția logo-ului.
 */
const Logo = ({ className = '' }) => (
  <span
    aria-hidden="true"
    className={`logo ${className}`}
    style={{ '--logo-url': `url("${logoUrl}")` }}
  />
);

export default Logo;
