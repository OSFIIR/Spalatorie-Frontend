import logoUrl from '@/shared/assets/logo.svg';
import './Logo.scss';

/**
 * Logo-ul, folosit ca mască: ia culoarea textului din jur (în ambele teme).
 * Înălțimea o stabilește clasa primită (`className`); lățimea urmează proporția logo-ului.
 */
const Logo = ({ className = '' }) => (
  <span
    aria-hidden="true"
    className={`logo ${className}`}
    style={{ '--logo-url': `url("${logoUrl}")` }}
  />
);

export default Logo;
