/**
 * @fileoverview Mesajul afișat în locul spălătoriei când căminul a fost dezactivat de super admin.
 *
 * Userul rămâne logat: poate intra pe profil (să-și schimbe căminul, dacă s-a mutat) și se poate deloga.
 * Când căminul e reactivat, bannerul dispare singur, fără refresh (vezi `hooks/useCaminStatus.js`).
 */
import { FiSlash } from 'react-icons/fi';
import { useSession } from '@/context/SessionProvider';
import './InactiveCaminBanner.scss';
import { t } from '@/i18n/i18n';

/**
 * @returns {import('react').JSX.Element}
 */
export default function InactiveCaminBanner() {
  const { activeCamin } = useSession();

  return (
    <section className="inactive-camin" role="status">
      <span className="inactive-camin__icon" aria-hidden="true">
        <FiSlash size={28} />
      </span>
      <h2 className="inactive-camin__title">{t('Spălătoria căminului {camin} nu este activă', { camin: activeCamin })}</h2>
      <p className="inactive-camin__text">
        {t('Momentan nu se pot face rezervări și nu poți vedea orarul mașinilor. Revino mai târziu sau întreabă administratorul căminului. Pagina se actualizează singură când spălătoria este reactivată.')}
      </p>
    </section>
  );
}
