/**
 * @fileoverview Selecțiile „în curs” ale celorlalți studenți (holds), ținute la zi, live.
 *
 * CE E UN HOLD?
 * Când un student selectează intervale în orar sau deschide „Pornește acum” la un uscător, browserul lui
 * anunță serverul: „țin ocupat uscătorul U1, azi, 14:00–15:00, cât mă hotărăsc”. Serverul păstrează anunțul
 * în memorie (expiră după un minut dacă nu e reînnoit) și îl trimite live tuturor din cămin. Ceilalți văd
 * intervalul ca „Rezervat de X” și nu îl mai pot alege.
 *
 * CE FACE HOOK-UL
 * 1. Cere lista curentă de la server (`GET /programari/{camin}/hold`).
 * 2. Ascultă mesajele live (`onLive('holds')`): fiecare mesaj e hold-ul nou al unui user, sau unul gol
 *    (selecția s-a eliberat). `applyHoldChange` înlocuiește hold-ul vechi al acelui user.
 * 3. Dacă legătura live s-a refăcut (mesaj `null`), cere din nou toată lista, ca să nu rămână ceva pierdut.
 * 4. Plasă de siguranță: cere lista și la fiecare 15 secunde, când userul revine în tab și când cineva
 *    cheamă `refreshHolds()` (de ex. serverul tocmai ne-a refuzat un hold, deci știm că altcineva ține
 *    aparatul). Un mesaj live pierdut nu mai poate lăsa un uscător „Disponibil” când de fapt e ținut.
 *
 * Hook-ul întoarce TOȚI hold-urile căminului. Pentru o singură mașină și o zi, folosește
 * `holdsForMachine(holds, machineId, day)` din `api/holdsApi.js`, care scoate și hold-urile tale.
 *
 * FOLOSIRE
 * `const allHolds = useHolds();`
 */
import { useEffect, useState } from 'react';
import { useSession } from '@rares/context/SessionProvider';
import { holdsApi, applyHoldChange } from '@rares/api/holdsApi';
import { onLive } from '@rares/live/socket';

/** Numele evenimentului din browser prin care cerem tuturor hook-urilor să reîncarce lista. */
const REFRESH_EVENT = 'holds:refresh';

/** La câte milisecunde reîncărcăm lista oricum, ca plasă de siguranță pentru mesajele live pierdute. */
const POLL_MS = 15000;

/** Cere tuturor componentelor care folosesc `useHolds` să reîncarce hold-urile de la server. */
export const refreshHolds = () => window.dispatchEvent(new Event(REFRESH_EVENT));

/**
 * @param {boolean} [enabled] `false` = nu cere nimic (de ex. pagina nu are nevoie de hold-uri acum).
 * @returns {Array<{ userId: string, numeComplet?: string, machine: string, data: string, intervale: Array<{ startTime: string, endTime: string }> }>}
 */
export function useHolds(enabled = true) {
  const { activeCamin } = useSession();
  const [holds, setHolds] = useState([]);

  useEffect(() => {
    if (!enabled || !activeCamin) return undefined;

    const load = () => {
      holdsApi
        .getAll(activeCamin)
        .then(setHolds)
        .catch(() => {});
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };

    load();
    const poll = setInterval(load, POLL_MS);
    window.addEventListener(REFRESH_EVENT, load);
    document.addEventListener('visibilitychange', onVisible);
    const stopLive = onLive('holds', (hold) => {
      if (hold) setHolds((list) => applyHoldChange(list, hold));
      else load();
    });

    return () => {
      clearInterval(poll);
      window.removeEventListener(REFRESH_EVENT, load);
      document.removeEventListener('visibilitychange', onVisible);
      stopLive();
    };
  }, [activeCamin, enabled]);

  return enabled ? holds : [];
}
