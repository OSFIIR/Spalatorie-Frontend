/**
 * @fileoverview Hook care numără invers până la un moment, actualizat în fiecare secundă.
 *
 * DE CE RECALCULĂM DIN ORA REALĂ ȘI NU SCĂDEM 1?
 * Browserul încetinește timerele în taburile din fundal (uneori le rulează doar o dată pe minut). Dacă am scădea
 * 1 la fiecare apel, după câteva minute în fundal countdown-ul ar rămâne în urmă. Așa, la fiecare apel calculăm
 * „cât mai e până la `end`” din ceasul real, deci afișajul e mereu corect când te întorci pe tab.
 */
import { useEffect, useState } from 'react';

/**
 * @param {Date | null} end Momentul final; `null` = nu număra (întoarce 0).
 * @returns {number} Secundele rămase (0 când s-a terminat).
 */
export function useCountdown(end) {
  const [now, setNow] = useState(() => Date.now());
  const endTime = end ? end.getTime() : null;

  useEffect(() => {
    if (endTime == null) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [endTime]);

  return endTime == null ? 0 : Math.max(0, Math.round((endTime - now) / 1000));
}
