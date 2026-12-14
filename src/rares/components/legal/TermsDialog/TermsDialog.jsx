/**
 * @fileoverview Fereastra pop-up cu termenii și condițiile, deschisă când bifezi „Accept termenii”.
 *
 * FLUXUL
 * 1. Userul bifează căsuța din formular (înregistrare sau creare cămin).
 * 2. În loc să se bifeze direct, se deschide fereastra asta, cu tot textul.
 * 3. „Accept” → bifa rămâne. „Închide”, ×, Escape sau click pe fundal → bifa nu se pune.
 *
 * CITIRE OBLIGATORIE (opțională, prin props)
 * Unde acceptarea are greutate (de ex. cine înregistrează un cămin își asumă administrarea lui), butonul
 * „Accept termenii” poate rămâne blocat până când:
 * - userul a derulat textul până la capăt (`requireScroll`), și
 * - a trecut un timp minim de la deschidere (`minReadSeconds`, de ex. 30 de secunde).
 * Sub buton apare ce mai lipsește („Derulează până la final”, „Poți accepta în 12 s”), ca userul să nu
 * creadă că butonul e stricat.
 *
 * Cum aflăm că s-a ajuns la final? Zona cu text are bara ei de derulare. Când poziția derulării (`scrollTop`)
 * plus înălțimea vizibilă (`clientHeight`) ajung la înălțimea totală a textului (`scrollHeight`), userul vede
 * ultimul rând. Dacă textul încape întreg fără derulare (ecran foarte mare), îl considerăm citit din prima.
 *
 * `createPortal` desenează fereastra direct în `<body>`, peste tot restul paginii, chiar dacă în cod
 * componenta stă în interiorul formularului.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocus } from '@rares/hooks/useDialogFocus';
import { FiX } from 'react-icons/fi';
import TermsContent from '@rares/components/legal/TermsContent/TermsContent';
import './TermsDialog.scss';
import { t } from '@rares/i18n/i18n';

/**
 * Câți pixeli înainte de capăt considerăm textul „derulat până la final”. Lasă o mică toleranță, pentru că
 * unele browsere opresc derularea cu o fracțiune de pixel înainte de capătul exact.
 */
const END_TOLERANCE_PX = 8;

/**
 * @param {object} props
 * @param {() => void} props.onAccept Chemată la „Accept”.
 * @param {() => void} props.onClose Chemată când fereastra se închide fără acceptare.
 * @param {boolean} [props.requireScroll=false] „Accept” se activează doar după ce textul e derulat până la final.
 * @param {number} [props.minReadSeconds=0] „Accept” se activează doar după atâtea secunde de la deschidere.
 * @returns {import('react').ReactPortal}
 */
export default function TermsDialog({ onAccept, onClose, requireScroll = false, minReadSeconds = 0 }) {
  // Focusul tastaturii intră în fereastră și revine la închidere (vezi `hooks/useDialogFocus.js`).
  const panelRef = useRef(null);
  useDialogFocus(panelRef);

  /** Zona cu text care se derulează. */
  const bodyRef = useRef(null);
  const [scrolledToEnd, setScrolledToEnd] = useState(!requireScroll);
  const [secondsLeft, setSecondsLeft] = useState(minReadSeconds);
  const canAccept = scrolledToEnd && secondsLeft <= 0;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Numărătoarea inversă: scade cu o secundă, cât timp a mai rămas ceva. Fiecare schimbare a lui
  // `secondsLeft` pornește următorul pas; la 0 se oprește singură.
  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft]);

  /** Verifică dacă se vede ultimul rând al textului. Odată atins, finalul rămâne „atins”. */
  const checkEnd = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - END_TOLERANCE_PX) setScrolledToEnd(true);
  }, []);

  // `ResizeObserver` anunță dimensiunea zonei imediat după afișare și apoi la fiecare redimensionare
  // (fereastră rotită, zoom). Așa prindem și cazul în care textul încape întreg, fără derulare.
  useEffect(() => {
    if (!requireScroll || !bodyRef.current) return undefined;
    const observer = new ResizeObserver(checkEnd);
    observer.observe(bodyRef.current);
    return () => observer.disconnect();
  }, [requireScroll, checkEnd]);

  /** Textul de sub buton: ce mai trebuie făcut ca „Accept” să se activeze. */
  // Cele 30 de secunde se numără de la DESCHIDEREA ferestrei, în paralel cu derularea. Arătăm secundele
  // rămase de la început, ca userul să vadă că timpul curge deja, chiar dacă încă n-a ajuns la final.
  let waitText = '';
  if (!scrolledToEnd && secondsLeft > 0) {
    waitText = t('Derulează până la finalul textului. Poți accepta în {s} s.', { s: secondsLeft });
  } else if (!scrolledToEnd) {
    waitText = t('Derulează până la finalul textului ca să poți accepta.');
  } else if (secondsLeft > 0) {
    waitText = t('Poți accepta în {s} s.', { s: secondsLeft });
  }

  return createPortal(
    <div className="terms-dialog" onClick={onClose}>
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-dialog-title"
        className="terms-dialog__box"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="terms-dialog__head">
          <h2 id="terms-dialog-title" className="terms-dialog__title">
            {t('Termeni și condiții')}
          </h2>
          <button type="button" className="terms-dialog__close" onClick={onClose} aria-label={t('Închide')}>
            <FiX size={18} />
          </button>
        </div>

        <div ref={bodyRef} className="terms-dialog__body" onScroll={requireScroll ? checkEnd : undefined}>
          <TermsContent compact />
        </div>

        <div className="terms-dialog__actions">
          {waitText && (
            <p className="terms-dialog__wait" role="status">
              {waitText}
            </p>
          )}
          <button
            type="button"
            className="auth-page__submit terms-dialog__accept"
            onClick={onAccept}
            disabled={!canAccept}
          >
            {t('Accept termenii')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
