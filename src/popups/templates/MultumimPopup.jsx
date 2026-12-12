/**
 * @fileoverview Pop-up „Mulțumim că folosești spălătoria”, cu reguli de bun-simț.
 * Culorile folosesc variabilele temei aplicației studenților (`var(--card-title)` etc.), deci se adaptează
 * temei luminoase/întunecate a studentului.
 */
/**
 * @returns {import('react').JSX.Element}
 */
const MultumimPopup = () => (
  <div>
    <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.25rem', fontWeight: 700, color: 'var(--card-title)' }}>
      Mulțumim că folosești spălătoria!
    </h2>
    <p style={{ margin: '0 0 0.75rem', fontSize: '0.95rem', lineHeight: 1.55, color: 'var(--card-muted)' }}>
      Te rugăm să ajungi la timp și să eliberezi mașina imediat după program. Așa ajunge rândul tuturor.
    </p>
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
      <button
        type="button"
        data-popup-close=""
        style={{
          padding: '0.6rem 1.1rem',
          border: 0,
          borderRadius: '0.75rem',
          background: 'var(--btn-bg)',
          color: '#ffffff',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        Am înțeles
      </button>
    </div>
  </div>
);

export default MultumimPopup;
