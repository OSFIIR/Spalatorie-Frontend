/**
 * @fileoverview Mesajul afișat userilor neaprobați.
 *
 * Regula aplicației: oricine își face cont poate intra și vedea orarul, dar poate rezerva doar după ce
 * un admin al căminului îl aprobă. Bannerul dispare singur la aprobare: serverul trimite userul
 * actualizat pe WebSocket (`/user/queue/me`), sesiunea se schimbă și React redesenează fără banner.
 */
import { FiClock } from 'react-icons/fi';
import { useSession } from '@rares/context/SessionProvider';
import './PendingBanner.scss';
import { t } from '@rares/i18n/i18n';

/**
 * @returns {import('react').JSX.Element}
 */
export default function PendingBanner() {
  const { user } = useSession();

  return (
    <div className="pending-banner" role="status">
      <FiClock className="pending-banner__icon" aria-hidden="true" />
      <p className="pending-banner__text">
        {t('Contul tău din căminul')} <strong>{user?.camin}</strong> {t('așteaptă aprobarea unui administrator.')}{' '}
        {t('Poți vedea orarul, dar vei putea face rezervări doar după aprobare. Pagina se actualizează singură.')}
      </p>
    </div>
  );
}
