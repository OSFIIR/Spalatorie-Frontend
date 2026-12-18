/**
 * @fileoverview „Paznicii” rutelor: componente care lasă să treacă doar cine are voie pe o pagină.
 *
 * CUM FUNCȚIONEAZĂ UN PAZNIC?
 * Învelește pagina: `<RequireAdmin allowed={...}><AdminPanel /></RequireAdmin>`. Dacă userul are voie,
 * desenează `children` (pagina). Dacă nu, îl redirecționează cu `<Navigate />`.
 *
 * ATENȚIE: E DOAR INTERFAȚĂ, NU SECURITATE
 * Orice cod din browser poate fi modificat de user. Paznicii doar evită să arătăm pagini care oricum n-ar
 * funcționa. Securitatea reală e pe server: el verifică cookie-ul de login și rolul la FIECARE cerere.
 *
 * ÎNTOARCEREA DUPĂ LOGIN
 * Cine deschide un link (de ex. `/rezervari`) fără să fie logat ajunge pe login. Ținem minte adresa în
 * `location.state.from`, iar după login îl ducem înapoi acolo. `safeRedirect` verifică adresa, ca să nu
 * poată fi folosită pentru a trimite userul pe alt site („open redirect”). Funcțiile ajutătoare stau în
 * `routes/paths.js` (un fișier cu componente React ar trebui să exporte doar componente).
 */
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useSession } from '@/context/SessionProvider';
import { t } from '@/i18n/i18n';
import { safeRedirect } from './paths';

/**
 * Doar pentru vizitatori nelogați (login, înregistrare...). Un user logat e trimis mai departe: pe pagina
 * pe care voia să ajungă înainte de login (dacă e sigură), altfel pe pagina principală.
 *
 * @param {{ children?: import('react').ReactNode }} props
 */
export function GuestOnly({ children = null }) {
  const { isAuthenticated } = useSession();
  const location = useLocation();
  if (!isAuthenticated) return children;
  return <Navigate to={safeRedirect(location.state?.from)} replace />;
}

/**
 * Pentru vizitatori pe o adresă protejată: îi trimite pe login și ține minte unde voiau să ajungă.
 *
 * @returns {import('react').JSX.Element}
 */
export function RedirectToLogin() {
  const location = useLocation();
  return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
}

/**
 * Doar administratorii aprobați pot accesa panoul.
 *
 * @param {{ allowed: boolean, children: import('react').ReactNode }} props
 */
export function RequireAdmin({ allowed, children }) {
  const { isAdmin } = useSession();
  if (allowed) return children;

  const message = isAdmin
    ? t('Contul tău trebuie aprobat pentru a accesa panoul de administrare.')
    : t('Această pagină este doar pentru administratori.');

  return (
    <main className="app-gate">
      <p role="alert">{message}</p>
      <Link to="/" className="app-gate__retry">
        {t('Înapoi la aplicație')}
      </Link>
    </main>
  );
}
