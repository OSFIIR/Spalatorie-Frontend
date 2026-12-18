/**
 * @fileoverview Un card cu iconiță, titlu, explicație și butoane, centrat pe pagină.
 *
 * Îl folosesc ecranele „speciale”, care nu au alt conținut: pagina inexistentă (404) și ecranul de eroare
 * (`ErrorBoundary`). Așa arată la fel și nu repetăm același CSS de două ori.
 *
 * `fullPage` îl centrează pe tot ecranul, pe fundalul aplicației. Îl folosim când nu avem meniu în jur
 * (de ex. vizitatorii nelogați sau o eroare care a stricat tot ecranul).
 */
import './StatusMessage.scss';

/**
 * @param {object} props
 * @param {import('react-icons').IconType} props.icon Iconița din `react-icons` (componenta, nu `<Icon />`).
 * @param {string} props.title
 * @param {import('react').ReactNode} props.children Textul explicativ.
 * @param {import('react').ReactNode} [props.actions] Butoane sau linkuri.
 * @param {boolean} [props.fullPage] Ocupă tot ecranul.
 * @returns {import('react').JSX.Element}
 */
export default function StatusMessage({ icon: Icon, title, children, actions, fullPage = false }) {
  const card = (
    <section className="status-message" role="status">
      <span className="status-message__icon" aria-hidden="true">
        <Icon size={28} />
      </span>
      <h1 className="status-message__title">{title}</h1>
      <div className="status-message__text">{children}</div>
      {actions && <div className="status-message__actions">{actions}</div>}
    </section>
  );

  return fullPage ? <main className="status-message-page">{card}</main> : card;
}
