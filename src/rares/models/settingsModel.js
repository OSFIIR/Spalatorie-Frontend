/**
 * @fileoverview Regulile setărilor de rezervare: valori implicite, formatare, validare.
 *
 * CE E UN „MODEL”?
 * Un fișier cu reguli pure: primește date, întoarce date, fără cereri la server și fără React.
 * E ușor de înțeles și de testat, iar aceeași regulă se folosește în mai multe pagini.
 *
 * DE CE VALIDĂM ȘI AICI, DACĂ VALIDEAZĂ ȘI SERVERUL?
 * Pentru experiența utilizatorului: vede imediat ce a greșit, fără să aștepte serverul.
 * Securitatea vine însă DOAR din verificările serverului. Codul din browser poate fi ocolit oricând.
 *
 * TIMPUL ÎN MINUTE
 * Orele sunt ținute ca număr de minute de la miezul nopții: 08:00 = 480, 21:30 = 1290.
 * Așa comparațiile și calculele sunt simple adunări, fără obiecte de dată.
 */
import { t } from '@rares/i18n/i18n';

/** Durata unui interval rezervabil, în minute. Toate orele sunt multipli de 30. */
export const SLOT_MINUTES = 30;

/**
 * Cum se folosesc uscătoarele într-un cămin (aceleași valori ca enum-ul `DRYER_STYLE` din backend).
 *
 * - `SAME` („la fel ca mașinile”): uscătoarele au orar, iar studenții le rezervă pe intervale de 30 de minute,
 *   din timp, exact ca la mașinile de spălat.
 * - `FIRST_COME` („primul venit, primul servit”): uscătoarele NU se rezervă din timp. Cine găsește un uscător
 *   liber apasă „Pornește acum”, alege cât durează programul, iar uscătorul apare ocupat pentru ceilalți,
 *   cu timpul rămas.
 */
export const DRYER_STYLES = Object.freeze({
  SAME: 'SAME',
  FIRST_COME: 'FIRST_COME',
});

/**
 * Normalizează valoarea primită de la server: orice altceva decât `FIRST_COME` (inclusiv lipsa câmpului,
 * la căminele create înainte să existe opțiunea) înseamnă sistemul clasic, cu orar.
 *
 * @param {unknown} value
 * @returns {'SAME' | 'FIRST_COME'}
 */
export const toDryerStyle = (value) =>
  value === DRYER_STYLES.FIRST_COME ? DRYER_STYLES.FIRST_COME : DRYER_STYLES.SAME;

/** Valorile folosite până sosesc setările reale ale căminului de la server. */
export const DEFAULT_SETTINGS = {
  /** 08:00 */
  openMinutes: 8 * 60,
  /** 21:00 */
  closeMinutes: 21 * 60,
  /** Câte intervale de 30 min poate rezerva un student pe zi la mașinile de spălat (4 = 2h). */
  maxSlots: 4,
  maxWasherSlotsPerDay: 4,
  /**
   * Câte intervale de 30 min poate folosi un student pe zi la uscătoare (`dryerMaxInt` din backend).
   * 6 = 3 ore, cât era limita fixă înainte să existe setarea. La „primul venit, primul servit” e și
   * cea mai lungă durată care se poate alege la „Pornește acum”.
   */
  maxDryerSlotsPerDay: 6,
  /** Sloturile din trecut nu pot fi rezervate. */
  blockPastSlots: true,
  /** Cu câte zile înainte se poate rezerva. */
  maxAdvanceDays: 7,
  /** Cum se folosesc uscătoarele (vezi `DRYER_STYLES`). */
  dryerStyle: DRYER_STYLES.SAME,
};

/**
 * Minute → oră afișabilă.
 *
 * @param {number} minutes Ex. `570`.
 * @returns {string} Ex. `09:30`.
 */
export const formatClock = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/**
 * Minute → durată afișabilă.
 *
 * @param {number} minutes Ex. `90`.
 * @returns {string} Ex. `1h 30min`.
 */
export const formatDuration = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h}h`, m && `${m}min`].filter(Boolean).join(' ') || '0min';
};

/**
 * Verifică setările din panoul de admin înainte de salvare.
 *
 * @param {Partial<typeof DEFAULT_SETTINGS>} settings
 * @returns {string | null} Mesajul de eroare de afișat, sau `null` dacă totul e în regulă.
 */
export const validateSettings = (settings) => {
  const {
    openMinutes,
    closeMinutes,
    maxSlots,
    maxWasherSlotsPerDay,
    maxDryerSlotsPerDay,
    blockPastSlots,
    maxAdvanceDays,
  } = settings ?? {};
  const isStep = (n) => Number.isInteger(n) && n % SLOT_MINUTES === 0;

  if (!isStep(openMinutes) || openMinutes < 0 || openMinutes > 24 * 60 - SLOT_MINUTES) {
    return t('Ora de deschidere nu este validă.');
  }
  if (!isStep(closeMinutes) || closeMinutes < SLOT_MINUTES || closeMinutes > 24 * 60) {
    return t('Ora de închidere nu este validă.');
  }
  if (closeMinutes <= openMinutes) {
    return t('Ora de închidere trebuie să fie după ora de deschidere.');
  }

  const totalSlots = (closeMinutes - openMinutes) / SLOT_MINUTES;
  if (!Number.isInteger(maxSlots) || maxSlots < 1) {
    return t('O rezervare trebuie să aibă cel puțin un interval.');
  }
  if (maxSlots > totalSlots) {
    return t('Limita depășește numărul de intervale dintr-o zi.');
  }

  if (maxWasherSlotsPerDay !== undefined) {
    if (!Number.isInteger(maxWasherSlotsPerDay) || maxWasherSlotsPerDay < 1 || maxWasherSlotsPerDay > totalSlots) {
      return t(
        'Numărul maxim de intervale pe zi pentru mașinile de spălat trebuie să fie între 1 și numărul total de intervale din zi.',
      );
    }
  }

  if (maxDryerSlotsPerDay !== undefined) {
    if (!Number.isInteger(maxDryerSlotsPerDay) || maxDryerSlotsPerDay < 1 || maxDryerSlotsPerDay > totalSlots) {
      return t(
        'Numărul maxim de intervale pe zi pentru uscătoare trebuie să fie între 1 și numărul total de intervale din zi.',
      );
    }
  }

  if (blockPastSlots !== undefined && typeof blockPastSlots !== 'boolean') {
    return t('Setarea pentru blocarea orelor trecute nu este validă.');
  }

  if (
    maxAdvanceDays !== undefined &&
    (!Number.isInteger(maxAdvanceDays) || maxAdvanceDays < 1 || maxAdvanceDays > 90)
  ) {
    return t('Numărul de zile în avans trebuie să fie între 1 și 90.');
  }

  return null;
};
