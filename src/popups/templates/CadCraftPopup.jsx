/**
 * @fileoverview Pop-up pentru hackathonul CAD&CRAFT organizat de OSFIIR, în culorile site-ului
 * cadathon.osfiir.ro (navy, verde, galben). E un pop-up „lat” (`data-popup-wide`): ocupă toată fereastra,
 * cu antet colorat.
 */
/** Paleta evenimentului, luată de pe cadathon.osfiir.ro. */
const NAVY = '#003566';
const GREEN = '#208A39';
const YELLOW = '#FFC300';
const ICE = '#EBF2FA';
const INK = '#1D1D1D';
/** Fonturile site-ului, cu variante de rezervă dacă nu sunt instalate. */
const DISPLAY = '"Bricolage Grotesque", "Arial Black", "Segoe UI", system-ui, sans-serif';
const BODY = 'Raleway, "Segoe UI", system-ui, sans-serif';

/** Cifrele evenimentului, afișate ca „cutii”. */
const STATS = [
  { value: '24', label: 'ore de foc' },
  { value: '96', label: 'echipe' },
  { value: '30+', label: 'parteneri' },
  { value: '7000€', label: 'premii minime' },
];

/** Cele două etape ale competiției. */
const STEPS = [
  { tag: 'CAD', text: 'Proiectare 3D pe o temă surpriză, aflată la deschidere.' },
  { tag: 'CRAFT', text: 'Asamblezi fizic prototipul și îl testezi în fața juriului.' },
];

/**
 * @returns {import('react').JSX.Element}
 */
const CadCraftPopup = () => (
  <div data-popup-wide="" style={{ fontFamily: BODY, color: INK, background: ICE }}>
    <div style={{ background: NAVY, padding: '2.25rem 2rem 2rem', color: '#ffffff' }}>
      <span
        style={{
          display: 'inline-block',
          padding: '0.35rem 0.85rem',
          borderRadius: '9999px',
          background: YELLOW,
          color: NAVY,
          fontFamily: DISPLAY,
          fontSize: '0.75rem',
          fontWeight: 800,
          letterSpacing: '0.08em',
        }}
      >
        OSFIIR · COMPETIȚIE 24H
      </span>
      <h2
        style={{
          margin: '1rem 0 0.4rem',
          fontFamily: DISPLAY,
          fontSize: '2.75rem',
          lineHeight: 1,
          fontWeight: 800,
          letterSpacing: '-0.01em',
          color: '#ffffff',
        }}
      >
        CAD<span style={{ color: YELLOW }}>&amp;</span>CRAFT
      </h2>
      <p style={{ margin: 0, fontFamily: DISPLAY, fontSize: '1.15rem', fontWeight: 600, color: ICE }}>
        De la idee la realitate în 24 de ore
      </p>
      <p style={{ margin: '0.9rem 0 0', fontSize: '0.95rem', lineHeight: 1.6, color: 'rgba(235, 242, 250, 0.85)' }}>
        Hackathonul de inginerie organizat de OSFIIR la Facultatea de Inginerie Industrială și Robotică. Îți aduci
        echipa și laptopul, iar de mâncare, cafea și materiale ne ocupăm noi.
      </p>
    </div>

    <div style={{ padding: '1.5rem 2rem 2rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
        {STATS.map((s) => (
          <div
            key={s.label}
            style={{
              flex: '1 1 6.5rem',
              padding: '0.85rem 0.75rem',
              borderRadius: '1rem',
              background: '#ffffff',
              textAlign: 'center',
              boxShadow: '0 6px 18px -10px rgba(0, 53, 102, 0.35)',
            }}
          >
            <div style={{ fontFamily: DISPLAY, fontSize: '1.6rem', fontWeight: 800, color: NAVY, lineHeight: 1.1 }}>
              {s.value}
            </div>
            <div style={{ marginTop: '0.2rem', fontSize: '0.78rem', fontWeight: 600, color: '#4b5563' }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gap: '0.6rem', marginTop: '1.1rem' }}>
        {STEPS.map((step) => (
          <div
            key={step.tag}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.85rem',
              padding: '0.8rem 1rem',
              borderRadius: '1rem',
              background: '#ffffff',
            }}
          >
            <span
              style={{
                flexShrink: 0,
                minWidth: '4.25rem',
                padding: '0.4rem 0.7rem',
                borderRadius: '9999px',
                background: GREEN,
                color: '#ffffff',
                fontFamily: DISPLAY,
                fontSize: '0.8rem',
                fontWeight: 800,
                textAlign: 'center',
                letterSpacing: '0.06em',
              }}
            >
              {step.tag}
            </span>
            <span style={{ fontSize: '0.92rem', lineHeight: 1.5, color: INK }}>{step.text}</span>
          </div>
        ))}
      </div>

      <p style={{ margin: '1.1rem 0 0', fontSize: '0.9rem', lineHeight: 1.55, color: '#374151' }}>
        Participare <strong style={{ color: GREEN }}>100% gratuită</strong>, echipe de 3, pentru studenți și elevi de
        liceu cu profil tehnic. Poți folosi orice soft CAD: SolidWorks, Fusion 360, CATIA, Onshape.
      </p>

      <div
        style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.5rem' }}
      >
        <button
          type="button"
          data-popup-close=""
          style={{
            padding: '0.75rem 1.25rem',
            borderRadius: '9999px',
            background: 'transparent',
            color: NAVY,
            border: `2px solid ${NAVY}`,
            fontFamily: DISPLAY,
            fontSize: '0.95rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Mai târziu
        </button>
        <a
          href="https://cadathon.osfiir.ro"
          target="_blank"
          rel="noopener noreferrer"
          data-popup-close=""
          style={{
            padding: '0.75rem 1.5rem',
            borderRadius: '9999px',
            background: YELLOW,
            color: NAVY,
            fontFamily: DISPLAY,
            fontSize: '0.95rem',
            fontWeight: 800,
            textDecoration: 'none',
            boxShadow: '0 8px 20px -8px rgba(255, 195, 0, 0.8)',
          }}
        >
          Află mai multe →
        </a>
      </div>
    </div>
  </div>
);

export default CadCraftPopup;
