/**
 * @fileoverview Pagina „404”: adresa scrisă nu există în aplicație.
 *
 * Înainte, o adresă greșită te muta tăcut pe pagina principală și nu înțelegeai de ce. Acum spunem clar
 * ce s-a întâmplat și oferim drumul înapoi.
 *
 * `standalone` = vizitator nelogat: pagina ocupă tot ecranul și duce spre login, nu spre spălătorie.
 */
import { Link, useLocation } from 'react-router-dom';
import { FiArrowLeft, FiCompass, FiHome } from 'react-icons/fi';
import StatusMessage from '@rares/components/ui/StatusMessage/StatusMessage';
import { t } from '@rares/i18n/i18n';

/**
 * @param {{ standalone?: boolean }} props
 * @returns {import('react').JSX.Element}
 */
export default function NotFoundPage({ standalone = false }) {
  const { pathname } = useLocation();

  return (
    <StatusMessage
      icon={FiCompass}
      title={t('Pagina nu există')}
      fullPage={standalone}
      actions={
        <>
          <Link className="status-message__btn" to={standalone ? '/login' : '/'}>
            <FiHome aria-hidden="true" /> {standalone ? t('Intră în cont') : t('Pagina principală')}
          </Link>
          {window.history.length > 1 && (
            <button
              type="button"
              className="status-message__btn status-message__btn--ghost"
              onClick={() => window.history.back()}
            >
              <FiArrowLeft aria-hidden="true" /> {t('Înapoi')}
            </button>
          )}
        </>
      }
    >
      <p>
        {t('Nu am găsit nimic la adresa')} <strong>{pathname}</strong>. {t('Poate linkul e vechi sau are o greșeală.')}
      </p>
    </StatusMessage>
  );
}
