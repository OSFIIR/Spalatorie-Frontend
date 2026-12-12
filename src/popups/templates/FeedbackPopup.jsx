/**
 * @fileoverview Pop-up care cere o părere scurtă, cu link către un formular.
 * „Sigur” are `data-popup-close`: deschide formularul în tab nou și închide pop-up-ul. Nu există buton
 * „Mai târziu”: pentru asta e X-ul ferestrei din aplicația studenților.
 */
/**
 * @returns {import('react').JSX.Element}
 */
const FeedbackPopup = () => (
  <div>
    <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.25rem', fontWeight: 700, color: 'var(--card-title)' }}>
      Ne ajuți cu o părere?
    </h2>
    <p style={{ margin: '0 0 0.75rem', fontSize: '0.95rem', lineHeight: 1.55, color: 'var(--card-muted)' }}>
      Spune-ne ce ai schimba la spălătorie sau la aplicație. Durează mai puțin de un minut.
    </p>
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1.25rem' }}>
      <a
        href="https://forms.gle/"
        target="_blank"
        rel="noopener noreferrer"
        data-popup-close=""
        style={{
          padding: '0.6rem 1.1rem',
          borderRadius: '0.75rem',
          background: 'var(--btn-bg)',
          color: '#ffffff',
          fontWeight: 700,
          textDecoration: 'none',
        }}
      >
        Sigur
      </a>
    </div>
  </div>
);

export default FeedbackPopup;
