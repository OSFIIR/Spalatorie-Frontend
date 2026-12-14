/**
 * @fileoverview Banda afișată deasupra profilului când căminul userului a fost șters.
 *
 * CE SE ÎNTÂMPLĂ CÂND UN CĂMIN E ȘTERS?
 * Contul studentului rămâne, dar căminul lui nu mai există. Serverul răspunde `NonExistentCamin`
 * la cererea pentru datele căminului, iar `useCaminStatus` întoarce `"deleted"`.
 * `AppShell` trimite atunci orice pagină spre `/profil`, iar aici explicăm de ce și ce are de făcut:
 * să-și aleagă noul cămin din secțiunea „Căminul” a profilului.
 *
 * Linkul „Alege noul cămin” duce la acea secțiune (`/profil/camin`) și derulează la cardul ei
 * (`#schimba-camin`), ca userul să nu-l caute, oricare secțiune a profilului ar fi deschisă.
 */
import { Link } from 'react-router-dom';
import { FiAlertTriangle } from 'react-icons/fi';
import { useSession } from '@rares/context/SessionProvider';
import './DeletedCaminNotice.scss';
import { t } from '@rares/i18n/i18n';

/**
 * @returns {import('react').JSX.Element}
 */
export default function DeletedCaminNotice() {
  const { user } = useSession();

  return (
    <div className="deleted-camin" role="alert">
      <FiAlertTriangle className="deleted-camin__icon" aria-hidden="true" />
      <div className="deleted-camin__body">
        <p className="deleted-camin__title">
          {t('Căminul {camin} nu mai există în aplicație', { camin: user?.camin })}
        </p>
        <p className="deleted-camin__text">
          {t(
            'Contul tău a rămas. Ca să poți folosi din nou spălătoria, alege căminul în care stai acum. Până te aprobă un administrator de acolo, nu vei putea face rezervări.',
          )}
        </p>
        <Link className="deleted-camin__link" to="/profil/camin#schimba-camin">
          {t('Alege noul cămin')}
        </Link>
      </div>
    </div>
  );
}
