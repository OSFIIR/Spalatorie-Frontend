import { useEffect, useState } from 'react';
import { FiDownload, FiSmartphone } from 'react-icons/fi';
import { t } from '@/i18n/i18n';
import { toast_success, toast_warn } from '@/utils/Toasts';

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  window.navigator.standalone === true;

const isIos = () => {
  const ua = window.navigator.userAgent || '';
  return /iPad|iPhone|iPod/i.test(ua);
};

const InstallAppCard = () => {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installed, setInstalled] = useState(isStandalone);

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

    window.addEventListener('beforeinstallprompt', handlePrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = async () => {
    if (installed) return;

    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
      return;
    }

    if (isIos()) {
      toast_warn(t('Pe iPhone: apasă Distribuie, apoi „Adaugă pe Ecranul principal”.'));
      return;
    }

    toast_warn(t('Folosește meniul browserului și alege „Instalează aplicația” sau „Adaugă pe ecranul principal”.'));
  };

  return (
    <section className="profile-page__card profile-page__install-card">
      <h3 className="profile-page__card-title">
        <FiSmartphone size={18} aria-hidden="true" />
        {t('Aplicația pe telefon')}
      </h3>
      <div className="profile-page__install-action">
        <div>
          <h4>{installed ? t('Aplicația este instalată') : t('Descarcă aplicația')}</h4>
          <p>
            {installed
              ? t('Folosești deja versiunea instalată pe acest dispozitiv.')
              : t('Instalează Spălătoria pe ecranul principal pentru acces rapid.')}
          </p>
        </div>
        <button
          type="button"
          className="profile-page__btn profile-page__btn--primary"
          onClick={install}
          disabled={installed}
        >
          <FiDownload size={17} aria-hidden="true" />
          {installed ? t('Instalată') : t('Descarcă aplicația')}
        </button>
      </div>
    </section>
  );
};

export default InstallAppCard;
