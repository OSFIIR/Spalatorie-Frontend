/**
 * @fileoverview Mesajul afișat în locul spălătoriei când căminul a fost dezactivat de super admin.
 *
 * Userul rămâne logat: poate intra pe profil (să-și schimbe căminul, dacă s-a mutat) și se poate deloga.
 * Când căminul e reactivat, bannerul dispare singur, fără refresh (vezi `hooks/useCaminStatus.js`).
 *
 * MESAJ DIFERIT PENTRU ADMINI
 * Un student e trimis la administratorul căminului. Dar adminul căminului nu are pe cine să întrebe
 * „în cămin”: doar super adminul OSFIIR poate redeschide spălătoria. De aceea, pentru admin explicăm
 * că și panoul de administrare e închis și îi dăm adresa la care să scrie (`OFFICE_EMAIL`).
 */
import { FiSlash } from 'react-icons/fi';
import { useSession } from '@rares/context/SessionProvider';
import { OFFICE_EMAIL } from '@rares/pages/CreateCaminPage/createCaminModel';
import './InactiveCaminBanner.scss';
import { t } from '@rares/i18n/i18n';

/**
 * @returns {import('react').JSX.Element}
 */
export default function InactiveCaminBanner() {
  const { activeCamin, isAdmin } = useSession();

  return (
    <section className="inactive-camin" role="status">
      <span className="inactive-camin__icon" aria-hidden="true">
        <FiSlash size={28} />
      </span>
      <h2 className="inactive-camin__title">
        {t('Spălătoria căminului {camin} nu este activă', { camin: activeCamin })}
      </h2>
      {isAdmin ? (
        <p className="inactive-camin__text">
          {t(
            'Spălătoria a fost închisă de OSFIIR. Cât timp e închisă, studenții nu pot face rezervări, iar panoul de administrare nu poate fi folosit. Pentru redeschidere, scrie-ne la',
          )}{' '}
          <a className="inactive-camin__link" href={`mailto:${OFFICE_EMAIL}`}>
            {OFFICE_EMAIL}
          </a>
          . {t('Pagina se actualizează singură când spălătoria este redeschisă.')}
        </p>
      ) : (
        <p className="inactive-camin__text">
          {t(
            'Momentan nu se pot face rezervări și nu poți vedea orarul mașinilor. Revino mai târziu sau întreabă administratorul căminului. Pagina se actualizează singură când spălătoria este reactivată.',
          )}
        </p>
      )}
    </section>
  );
}
