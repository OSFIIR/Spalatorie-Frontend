import { FiClock } from 'react-icons/fi';
import { useSession } from '@/features/auth/SessionProvider';
import './PendingBanner.scss';

export default function PendingBanner() {
  const { user } = useSession();

  return (
    <div className="pending-banner" role="status">
      <FiClock className="pending-banner__icon" aria-hidden="true" />
      <p className="pending-banner__text">
        Contul tău din căminul <strong>{user?.camin}</strong> așteaptă aprobarea unui administrator.
        Poți vedea orarul, dar vei putea face rezervări doar după aprobare. Pagina se actualizează singură.
      </p>
    </div>
  );
}
