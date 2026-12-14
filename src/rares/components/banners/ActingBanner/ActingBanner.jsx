/**
 * @fileoverview Banda afișată sub meniu când un super admin administrează alt cămin decât al lui.
 *
 * Îi amintește în ce cămin lucrează și îi dă două ieșiri: înapoi la panoul de super admin
 * („Toate căminele”) sau înapoi în căminul propriu. Pentru ceilalți useri nu afișează nimic (`null`).
 */
import { FiGrid, FiLogOut } from 'react-icons/fi';
import { useSession } from '@rares/context/SessionProvider';
import { SUPERADMIN_URL } from '@rares/config/env';
import './ActingBanner.scss';
import { t } from '@rares/i18n/i18n';

/**
 * @returns {import('react').JSX.Element | null}
 */
const ActingBanner = () => {
  const { isActing, activeCamin, exitActing } = useSession();
  if (!isActing) return null;

  return (
    <div className="acting-banner" role="status">
      <span className="acting-banner__text">
        {t('Super admin · administrezi căminul')} <strong>{activeCamin}</strong>
      </span>
      <div className="acting-banner__actions">
        <a className="acting-banner__btn" href={SUPERADMIN_URL}>
          <FiGrid size={14} aria-hidden="true" />
          {t('Toate căminele')}
        </a>
        <button type="button" className="acting-banner__btn" onClick={exitActing}>
          <FiLogOut size={14} aria-hidden="true" />
          {t('Căminul meu')}
        </button>
      </div>
    </div>
  );
};

export default ActingBanner;
