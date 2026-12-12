/**
 * @fileoverview Cele trei inele din dashboard: cât la sută din mașini, uscătoare și conturi sunt active.
 */
/**
 * Inele concentrice SVG pentru disponibilitatea sistemului.
 *
 * @param {{ items: Array<{ label: string, percent: number, tone: "washer" | "dryer" | "users" }> }} props
 *   `tone` alege culoarea inelului din SCSS (`adm__ring--washer` etc.).
 */
export default function ConcentricRings({ items }) {
  const size = 136;
  const center = size / 2;
  const radii = [54, 41, 28];

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="adm__rings-svg"
      aria-hidden="true"
    >
      {items.slice(0, 3).map((item, idx) => {
        const r = radii[idx];
        const circumference = 2 * Math.PI * r;
        const pct = Math.max(0, Math.min(100, item.percent || 0));
        const visiblePct = pct === 0 ? 1 : pct;
        const dashOffset = circumference - (visiblePct / 100) * circumference;

        return (
          <g key={item.label}>
            <circle
              cx={center}
              cy={center}
              r={r}
              fill="none"
              className="adm__ring-track"
              strokeWidth="7"
            />
            <circle
              cx={center}
              cy={center}
              r={r}
              fill="none"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform={`rotate(-90 ${center} ${center})`}
              className={`adm__ring-progress adm__ring--${item.tone}`}
            />
          </g>
        );
      })}
    </svg>
  );
}
