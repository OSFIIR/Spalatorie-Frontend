import { Link } from 'react-router-dom';
import Logo from '@/components/ui/Logo/Logo';
import { useCaminDocuments } from '@/hooks/useCaminDocuments';
import { openCookieSettings } from '@/analytics/consent';
import './Footer.scss';
import { t } from '@/i18n/i18n';

/**
 * Subsolul aplicației pentru paginile principale, cu linkuri rapide și documentele căminului.
 *
 * @param {{ isAdmin: boolean }} props
 * @returns {import('react').JSX.Element}
 */
const Footer = ({ isAdmin }) => {
  const year = new Date().getFullYear();
  const documents = useCaminDocuments();

  return (
    <footer className="app-footer">
      <div className="app-footer__container">
        <div className="app-footer__card">
          <div className="app-footer__top">
            <div className="app-footer__brand-col">
              <Link to="/" className="app-footer__brand" aria-label={t('OSFIIR, pagina principală')}>
                <Logo className="app-footer__logo" />
              </Link>
              <p className="app-footer__desc">
                {t(
                  'Platformă digitală pentru programarea și gestionarea mașinilor de spălat și a uscătoarelor din cămin, dezvoltată în cadrul Organizației Studenților din Facultatea de Inginerie Industrială și Robotică.',
                )}
              </p>
              {/* Contactul OSFIIR: linkurile deschid direct aplicația de email (`mailto:`) sau apelul (`tel:`). */}
              <p className="app-footer__contact">
                {t('Ai o întrebare? Contactează-ne la')}{' '}
                <a href="mailto:office@osfiir.ro" className="app-footer__contact-link">
                  office@osfiir.ro
                </a>{' '}
                {t('sau la')}{' '}
                <a href="tel:+40731080207" className="app-footer__contact-link">
                  +40 731 080 207
                </a>
              </p>
            </div>

            <div className="app-footer__cols">
              <div className="app-footer__col">
                <h2 className="app-footer__col-title">{t('Navigare')}</h2>
                <ul className="app-footer__list">
                  <li>
                    <Link to="/" className="app-footer__link">
                      {t('Mașini & Uscătoare')}
                    </Link>
                  </li>
                  <li>
                    <Link to="/rezervari" className="app-footer__link">
                      {t('Rezervările mele')}
                    </Link>
                  </li>
                  <li>
                    <Link to="/profil" className="app-footer__link">
                      {t('Profilul meu')}
                    </Link>
                  </li>
                  <li>
                    <Link to="/termeni" className="app-footer__link" data-tutorial="terms-link">
                      {t('Termeni și condiții')}
                    </Link>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="app-footer__link app-footer__link-btn"
                      data-tutorial="cookie-settings"
                      onClick={openCookieSettings}
                    >
                      {t('Setări cookie')}
                    </button>
                  </li>
                  {isAdmin && (
                    <li>
                      <Link to="/admin" className="app-footer__link">
                        {t('Panou Administrator')}
                      </Link>
                    </li>
                  )}
                </ul>
              </div>

              <div className="app-footer__col">
                <h2 className="app-footer__col-title">{t('Ghiduri & Regulamente')}</h2>
                <ul className="app-footer__list" data-tutorial="regulations-links">
                  {documents.length === 0 ? (
                    <li className="app-footer__empty">{t('Fără documente încărcate.')}</li>
                  ) : (
                    documents.slice(0, 4).map((item) => (
                      <li key={item.id}>
                        <a href={item.href} target="_blank" rel="noopener noreferrer" className="app-footer__link">
                          {item.title}
                        </a>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          </div>

          <div className="app-footer__bottom">
            <p className="app-footer__copy">© OSFIIR {year}. All rights reserved.</p>
            <p className="app-footer__made-by">
              {t('Realizat de')} <strong>Drăguțu Matei</strong> &amp; <strong>Păvăloiu Robert</strong>
            </p>
          </div>
        </div>

        {/* Textul gigant OSFIIR estompat în partea de jos */}
        <div className="app-footer__watermark" aria-hidden="true">
          {t('OSFIIR')}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
