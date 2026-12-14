/**
 * @fileoverview Bandă subțire „Spălătoria e închisă” pentru super admin.
 *
 * DE CE DOAR PENTRU SUPER ADMIN?
 * Studenții și adminii unui cămin închis nu văd deloc spălătoria: `AppShell` le arată în loc
 * `InactiveCaminBanner`. Super adminul, în schimb, vede tot (`useCaminStatus` e mereu „activ” pentru el),
 * ca să poată verifica și repara căminul. Fără această bandă, n-ar avea de unde ști că studenții
 * căminului văd de fapt „spălătoria nu este activă”.
 *
 * Banda nu blochează nimic: doar informează. Apare și în aplicație, și în panoul de administrare,
 * și dispare singură când căminul e redeschis (datele căminului vin live, vezi `CaminProvider`).
 */
import { FiSlash } from 'react-icons/fi';
import { useSession } from '@rares/context/SessionProvider';
import { useCamin } from '@rares/hooks/useCamin';
import './ClosedCaminNotice.scss';
import { t } from '@rares/i18n/i18n';

/**
 * @returns {import('react').JSX.Element | null} Nimic dacă nu e super admin sau dacă spălătoria e deschisă.
 */
export default function ClosedCaminNotice() {
  const { isSuperAdmin, activeCamin } = useSession();
  const { camin } = useCamin();

  if (!isSuperAdmin || camin?.isActive !== false) return null;

  return (
    <div className="closed-camin" role="status">
      <FiSlash className="closed-camin__icon" aria-hidden="true" />
      <p className="closed-camin__text">
        <strong>{t('Spălătoria căminului {camin} este închisă.', { camin: activeCamin })}</strong>{' '}
        {t('Studenții și adminii căminului nu o pot folosi. O poți redeschide din panoul de super admin.')}
      </p>
    </div>
  );
}
