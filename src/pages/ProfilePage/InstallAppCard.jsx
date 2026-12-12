import { useEffect, useState } from 'react';
import { FiDownload, FiSmartphone } from 'react-icons/fi';
import { t } from '@/i18n/i18n';
import { toast_success } from '@/utils/Toasts';
import PwaInstallModal from './PwaInstallModal';

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true;

const isIos = () => {
  const ua = window.navigator.userAgent || '';
  return /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
};

const isMobileOrTablet = () => window.matchMedia('(max-width: 1023px)').matches;

const InstallAppCard = () => {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installed, setInstalled] = useState(isStandalone);
  const [showIosTutorial, setShowIosTutorial] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updateBusy, setUpdateBusy] = useState(false);
  const ios = isIos();
  const mobile = isMobileOrTablet();

  useEffect(() => {
    const handlePrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setInstalled(true);
      toast_success(t('Aplicația a fost instalată.'));
    };
    const handleUpdate = () => setUpdateAvailable(true);

    window.addEventListener('beforeinstallprompt', handlePrompt);
    window.addEventListener('appinstalled', handleInstalled);
    window.addEventListener('pwa-update-ready', handleUpdate);
    navigator.serviceWorker?.getRegistration().then((registration) => {
      if (registration?.waiting) setUpdateAvailable(true);
    });
    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt);
      window.removeEventListener('appinstalled', handleInstalled);
      window.removeEventListener('pwa-update-ready', handleUpdate);
    };
  }, []);

  const install = async () => {
    if (installed) return;

    if (installPrompt) {
      try {
        installPrompt.prompt();
        const choice = await installPrompt.userChoice;
        setInstallPrompt(null);
        if (choice.outcome === 'accepted') toast_success(t('Instalarea aplicației a început.'));
      } catch {
        setInstallPrompt(null);
      }
      return;
    }

    if (ios) setShowIosTutorial(true);
  };

  const updateApp = async () => {
    if (updateBusy) return;
    setUpdateBusy(true);
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration?.waiting) {
      sessionStorage.setItem('pwa-update-reloading', '1');
      registration.waiting.postMessage({ type: 'SKIP_WAITING' });
    } else {
      setUpdateAvailable(false);
      setUpdateBusy(false);
    }
  };

  if (!mobile) return null;

  return (
    <section className="profile-page__card profile-page__install-card">
      <h3 className="profile-page__card-title">
        <FiSmartphone size={18} aria-hidden="true" />
        {t('Aplicația pe telefon')}
      </h3>
      <div className="profile-page__install-action">
        <div>
          <h4>
            {installed
              ? t('Aplicația este instalată')
              : ios
                ? t('Instalează pe iPhone')
                : installPrompt
                  ? t('Descarcă aplicația')
                  : t('Instalarea nu este disponibilă în acest browser')}
          </h4>
          <p>
            {installed
              ? t('Folosești deja versiunea instalată pe acest dispozitiv.')
              : ios
                ? t('Instalează Spălătoria pe ecranul principal pentru acces rapid.')
                : installPrompt
                  ? t('Confirmă instalarea în fereastra browserului.')
                  : t('Deschide aplicația în Chrome sau în alt browser compatibil PWA.')}
          </p>
        </div>
        {!installed && (ios || installPrompt) && (
          <button type="button" className="profile-page__btn profile-page__btn--primary" onClick={install}>
            <FiDownload size={17} aria-hidden="true" />
            {ios ? t('Vezi pașii') : t('Instalează aplicația')}
          </button>
        )}
        {installed && (
          <button type="button" className="profile-page__btn profile-page__btn--secondary" disabled>
            <FiDownload size={17} aria-hidden="true" />
            {t('Instalată')}
          </button>
        )}
      </div>

      {updateAvailable && (
        <div className="profile-page__install-action profile-page__update-action">
          <div>
            <h4>{t('Este disponibilă o versiune nouă')}</h4>
            <p>{t('Actualizarea se va aplica fără a te deloga.')}</p>
          </div>
          <button
            type="button"
            className="profile-page__btn profile-page__btn--primary"
            onClick={updateApp}
            disabled={updateBusy}
          >
            {updateBusy ? t('Se actualizează...') : t('Actualizează')}
          </button>
        </div>
      )}

      {showIosTutorial && <PwaInstallModal onClose={() => setShowIosTutorial(false)} />}
    </section>
  );
};

export default InstallAppCard;
