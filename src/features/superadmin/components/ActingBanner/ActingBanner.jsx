import { FiGrid, FiLogOut } from 'react-icons/fi';
import { useSession } from '@/features/auth/SessionProvider';
import { SUPERADMIN_URL } from '@/core/config';
import './ActingBanner.scss';

const ActingBanner = () => {
  const { isActing, activeCamin, exitActing } = useSession();
  if (!isActing) return null;

  return (
    <div className="acting-banner" role="status">
      <span className="acting-banner__text">
        Super admin · administrezi căminul <strong>{activeCamin}</strong>
      </span>
      <div className="acting-banner__actions">
        <a className="acting-banner__btn" href={SUPERADMIN_URL}>
          <FiGrid size={14} aria-hidden="true" />
          Toate căminele
        </a>
        <button type="button" className="acting-banner__btn" onClick={exitActing}>
          <FiLogOut size={14} aria-hidden="true" />
          Căminul meu
        </button>
      </div>
    </div>
  );
};

export default ActingBanner;
