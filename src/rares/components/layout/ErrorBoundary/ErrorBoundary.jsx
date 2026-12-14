/**
 * @fileoverview „Plasa de siguranță” a aplicației: prinde erorile din randare și arată un mesaj în loc de ecran alb.
 *
 * PROBLEMA
 * Dacă o componentă aruncă o eroare cât se desenează (de ex. citește `undefined.name`), React scoate TOT
 * arborele din pagină. Userul rămâne cu un ecran alb și nu știe ce să facă.
 *
 * SOLUȚIA: UN ERROR BOUNDARY
 * O componentă care învelește altele și „prinde” erorile lor, ca un `try/catch` pentru randare. React oferă
 * asta doar prin componente de tip clasă (`class ... extends Component`), cu două metode speciale:
 * - `getDerivedStateFromError` → spune ce stare să avem după eroare (aici: `{ error }`), deci ce să desenăm;
 * - `componentDidCatch` → loc pentru raportarea erorii (aici: doar în consolă, în dezvoltare).
 *
 * CE NU PRINDE: erorile din `onClick`, din `await` sau din `setTimeout`. Pe acelea le tratăm unde apar
 * (cu `try/catch` și mesaje toast).
 *
 * VERSIUNE NOUĂ PE SERVER
 * Paginile se încarcă pe bucăți (vezi `routes/lazyPage.js`). Dacă publicăm o versiune nouă cât userul are
 * aplicația deschisă, bucățile vechi dispar de pe server și încărcarea lor dă eroare. Atunci nu arătăm
 * „ceva n-a mers”, ci reîncărcăm pagina o singură dată, ca userul să primească versiunea nouă.
 *
 * `resetKey` (de obicei adresa paginii): când se schimbă, ștergem eroarea. Așa, dacă o pagină a crăpat,
 * userul poate apăsa pe alt link din meniu și restul aplicației merge mai departe.
 */
import { Component } from 'react';
import { FiAlertTriangle, FiHome, FiRefreshCw } from 'react-icons/fi';
import StatusMessage from '@rares/components/ui/StatusMessage/StatusMessage';
import { isChunkLoadError, reloadOnceForNewVersion } from '@rares/routes/lazyPage';
import { logError } from '@rares/utils/logger';
import { IS_DEV } from '@rares/config/env';
import { t } from '@rares/i18n/i18n';

/**
 * @typedef {object} ErrorBoundaryProps
 * @property {import('react').ReactNode} children
 * @property {unknown} [resetKey] Când se schimbă, ecranul de eroare dispare și se încearcă din nou.
 * @property {boolean} [fullPage] Mesajul ocupă tot ecranul (pentru eroarea de la rădăcina aplicației).
 */

/** @extends {Component<ErrorBoundaryProps, { error: Error | null, resetKey: unknown }>} */
export default class ErrorBoundary extends Component {
  /** @param {ErrorBoundaryProps} props */
  constructor(props) {
    super(props);
    this.state = { error: null, resetKey: props.resetKey };
  }

  /**
   * Chemată de React după ce un copil a aruncat o eroare. Ce întoarcem devine noua stare.
   *
   * @param {Error} error
   */
  static getDerivedStateFromError(error) {
    return { error };
  }

  /**
   * Chemată de React la fiecare randare. Dacă s-a schimbat `resetKey` (userul a mers pe altă pagină),
   * uităm eroarea veche.
   *
   * @param {ErrorBoundaryProps} props
   * @param {{ error: Error | null, resetKey: unknown }} state
   */
  static getDerivedStateFromProps(props, state) {
    if (props.resetKey !== state.resetKey) return { error: null, resetKey: props.resetKey };
    return null;
  }

  /**
   * @param {Error} error
   * @param {{ componentStack?: string }} info
   */
  componentDidCatch(error, info) {
    if (isChunkLoadError(error)) {
      reloadOnceForNewVersion();
      return;
    }
    logError('app:render', IS_DEV ? { error, componentStack: info?.componentStack } : error);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const newVersion = isChunkLoadError(error);

    return (
      <StatusMessage
        icon={FiAlertTriangle}
        title={newVersion ? t('A apărut o versiune nouă') : 'Ceva n-a mers'}
        fullPage={this.props.fullPage}
        actions={
          <>
            <button type="button" className="status-message__btn" onClick={() => window.location.reload()}>
              <FiRefreshCw aria-hidden="true" /> {t('Reîncarcă pagina')}
            </button>
            <a className="status-message__btn status-message__btn--ghost" href="/">
              <FiHome aria-hidden="true" /> {t('Pagina principală')}
            </a>
          </>
        }
      >
        <p>
          {newVersion
            ? t('Aplicația a fost actualizată. Reîncarcă pagina ca să primești versiunea nouă.')
            : t(
                'Pagina a întâmpinat o eroare neașteptată. Rezervările tale nu sunt afectate. Reîncarcă pagina, iar dacă problema se repetă, anunță administratorul căminului.',
              )}
        </p>
      </StatusMessage>
    );
  }
}
