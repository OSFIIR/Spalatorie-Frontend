import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FiCheck, FiMenu, FiPlusSquare, FiShare, FiSmartphone, FiX } from 'react-icons/fi';
import { useDialogFocus } from '@/hooks/useDialogFocus';
import { t } from '@/i18n/i18n';
import './PwaInstallModal.scss';

const IOS_TUTORIAL_DISMISSED_KEY = 'pwa-ios-tutorial-dismissed';

const PwaInstallModal = ({ onClose, platform = 'ios' }) => {
  const panelRef = useRef(null);
  useDialogFocus(panelRef);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const closeAndRemember = () => {
    try {
      localStorage.setItem(IOS_TUTORIAL_DISMISSED_KEY, '1');
    } catch {
      // The tutorial can still close if browser storage is restricted.
    }
    onClose();
  };

  return createPortal(
    <div className="pwa-install-modal" role="presentation" onClick={closeAndRemember}>
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-install-title"
        className="pwa-install-modal__box"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="pwa-install-modal__head">
          <div className="pwa-install-modal__icon" aria-hidden="true">
            <FiSmartphone size={24} />
          </div>
          <button
            type="button"
            className="pwa-install-modal__close"
            onClick={closeAndRemember}
            aria-label={t('Închide')}
          >
            <FiX size={18} />
          </button>
        </div>

        <h3 id="pwa-install-title" className="pwa-install-modal__title">
          {platform === 'android'
            ? t('Instalează Spălătoria pe Android')
            : t('Instalează Spălătoria pe iPhone sau iPad')}
        </h3>
        <p className="pwa-install-modal__description">
          {platform === 'android'
            ? t('Confirmă instalarea din meniul Chrome.')
            : t('iPhone-ul sau iPad-ul cere confirmare manuală. Urmează pașii în Safari.')}
        </p>

        {platform === 'android' ? (
          <ol className="pwa-install-modal__steps">
            <li>
              <span className="pwa-install-modal__step-icon"><FiMenu size={20} /></span>
              <div>
                <strong>{t('1. Deschide meniul Chrome')}</strong>
                <p>{t('Apasă cele trei puncte din colțul din dreapta sus.')}</p>
              </div>
            </li>
            <li>
              <span className="pwa-install-modal__step-icon"><FiPlusSquare size={20} /></span>
              <div>
                <strong>{t('2. Alege „Instalează aplicația”')}</strong>
                <p>{t('Dacă nu apare, alege „Adaugă pe ecranul principal”.')}</p>
              </div>
            </li>
            <li>
              <span className="pwa-install-modal__step-icon"><FiCheck size={20} /></span>
              <div>
                <strong>{t('3. Confirmă instalarea')}</strong>
                <p>{t('Aplicația va fi adăugată pe ecranul principal.')}</p>
              </div>
            </li>
          </ol>
        ) : (
          <ol className="pwa-install-modal__steps">
            <li>
              <span className="pwa-install-modal__step-icon"><FiShare size={20} /></span>
              <div>
                <strong>{t('1. Deschide meniul Distribuie')}</strong>
                <p>{t('Apasă pictograma Distribuie din bara browserului.')}</p>
              </div>
            </li>
            <li>
              <span className="pwa-install-modal__step-icon"><FiPlusSquare size={20} /></span>
              <div>
                <strong>{t('2. Alege „Adaugă pe Ecranul principal”')}</strong>
                <p>{t('Poate fi necesar să derulezi lista de acțiuni pentru a-l găsi.')}</p>
              </div>
            </li>
            <li>
              <span className="pwa-install-modal__step-icon"><FiSmartphone size={20} /></span>
              <div>
                <strong>{t('3. Activează „Deschide ca aplicație”')}</strong>
                <p>{t('Dacă iPhone-ul sau iPad-ul afișează această opțiune, activeaz-o.')}</p>
              </div>
            </li>
            <li>
              <span className="pwa-install-modal__step-icon"><FiCheck size={20} /></span>
              <div>
                <strong>{t('4. Apasă Adaugă')}</strong>
                <p>{t('Confirmarea finală se face numai din meniul dispozitivului.')}</p>
              </div>
            </li>
          </ol>
        )}

        <button type="button" className="profile-page__btn profile-page__btn--primary" onClick={closeAndRemember}>
          {t('Am înțeles')}
        </button>
      </div>
    </div>,
    document.body,
  );
};

export { IOS_TUTORIAL_DISMISSED_KEY };
export default PwaInstallModal;
