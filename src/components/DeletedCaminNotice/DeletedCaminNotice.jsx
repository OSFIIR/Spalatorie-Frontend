/**
 * @fileoverview Banda afișată deasupra profilului când căminul userului a fost șters.
 *
 * CE SE ÎNTÂMPLĂ CÂND UN CĂMIN E ȘTERS?
 * Contul studentului rămâne, dar căminul lui nu mai există. Serverul răspunde `NonExistentCamin`
 * la cererea pentru datele căminului, iar `useCaminStatus` întoarce `"deleted"`.
 * `AppShell` trimite atunci orice pagină spre `/profil`, iar aici explicăm de ce și ce are de făcut:
 * să-și aleagă noul cămin din cardul „Schimbă căminul”, mai jos pe aceeași pagină.
 *
 * Linkul „Alege noul cămin” derulează direct la acel card (`#schimba-camin`), ca userul să nu-l caute.
 */
import { FiAlertTriangle } from 'react-icons/fi';
import { useSession } from '@/context/SessionProvider';
import './DeletedCaminNotice.scss';
import { t } from '@/i18n/i18n';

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
          {t('Contul tău a rămas. Ca să poți folosi din nou spălătoria, alege căminul în care stai acum. Până te aprobă un administrator de acolo, nu vei putea face rezervări.')}
        </p>
        <a className="deleted-camin__link" href="#schimba-camin">
          {t('Alege noul cămin')}
        </a>
      </div>
    </div>
  );
}
