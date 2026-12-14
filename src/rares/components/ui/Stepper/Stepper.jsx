/**
 * @fileoverview Indicatorul de progres al unui formular pe pași: cercuri numerotate, cu titlu.
 *
 * Pașii terminați au bifă și se pot apăsa (te întorci la ei). Pașii viitori nu se pot apăsa, ca userul să
 * treacă prin validarea fiecărui pas în ordine.
 *
 * LEGĂTURA DINTRE PAȘI
 * Între două cercuri e o linie (desenată în `Stepper.scss`, cu `::before` pe fiecare pas în afară de
 * primul). Linia devine verde pe măsură ce pașii sunt parcurși, deci se vede drumul făcut până la pasul
 * curent. Pe telefon titlurile se ascund (nu încap), cercurile și liniile rămân, iar deasupra apare
 * „Pasul X din N” + titlul pasului curent.
 */
import { FiCheck } from 'react-icons/fi';
import './Stepper.scss';
import { t } from '@rares/i18n/i18n';

/**
 * @param {object} props
 * @param {Array<{ id: string, title: string }>} props.steps
 * @param {number} props.current Indexul pasului curent.
 * @param {(index: number) => void} props.onSelect Chemată la click pe un pas deja parcurs.
 */
export default function Stepper({ steps, current, onSelect }) {
  return (
    <nav className="stepper" aria-label={t('Pașii formularului')}>
      <p className="stepper__mobile">
        {t('Pasul {n} din {total}', { n: current + 1, total: steps.length })} ·{' '}
        <strong>{t(steps[current].title)}</strong>
      </p>
      <ol className="stepper__list">
        {steps.map((step, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li
              key={step.id}
              className={`stepper__item ${done ? 'stepper__item--done' : ''} ${active ? 'stepper__item--active' : ''}`}
            >
              <button
                type="button"
                className="stepper__dot"
                onClick={() => onSelect(index)}
                disabled={!done}
                aria-current={active ? 'step' : undefined}
                aria-label={t('Pasul {n}: {title}', { n: index + 1, title: t(step.title) })}
              >
                {done ? <FiCheck size={14} aria-hidden="true" /> : index + 1}
              </button>
              <span className="stepper__title">{t(step.title)}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
