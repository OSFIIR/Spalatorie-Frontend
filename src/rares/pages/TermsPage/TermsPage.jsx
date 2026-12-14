/**
 * @fileoverview Pagina `/termeni`: termenii și condițiile, deschisă din subsol.
 *
 * Merge și pentru vizitatorii nelogați (de exemplu din bannerul de cookie-uri, pe pagina de login) și
 * pentru cei logați:
 * - nelogat → `AppRoutes` o afișează singură, cu logo și un link înapoi la login (`standalone`);
 * - logat → `AppShell` o afișează între meniu și subsol, ca orice altă pagină a aplicației.
 *
 * Textul vine din `TermsContent`, același cu cel din fereastra pop-up de la înregistrare.
 */
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Logo from '@rares/components/ui/Logo/Logo';
import TermsContent from '@rares/components/legal/TermsContent/TermsContent';
import './TermsPage.scss';
import { t } from '@rares/i18n/i18n';

/**
 * @param {{ standalone?: boolean }} props `true` când userul nu e logat (pagina nu are meniu și subsol).
 * @returns {import('react').JSX.Element}
 */
export default function TermsPage({ standalone = false }) {
  const { hash } = useLocation();

  /** Linkul `/termeni#cookie-uri` sare direct la secțiunea despre cookie-uri. */
  useEffect(() => {
    if (!hash) return;
    document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [hash]);

  const article = (
    <article className="terms-page__card">
      <h1 className="terms-page__title" data-tutorial="terms-heading">
        {t('Termeni și condiții')}
      </h1>
      <TermsContent />
    </article>
  );

  if (!standalone) return <div className="terms-page">{article}</div>;

  return (
    <div className="terms-page terms-page--standalone">
      <header className="terms-page__header">
        <Link to="/login" className="terms-page__brand" aria-label={t('Înapoi la login')}>
          <Logo className="terms-page__logo" />
        </Link>
        <Link to="/login" className="terms-page__back">
          {t('Intră în cont')}
        </Link>
      </header>
      {article}
    </div>
  );
}
