/**
 * @fileoverview Hook care spune dacă spălătoria căminului activ poate fi folosită.
 *
 * DE CE E NEVOIE DE EL?
 * Super adminul poate dezactiva un cămin. Studenții și adminii lui pot încă să se logheze, dar nu trebuie
 * să mai vadă nimic din spălătorie: nici mașini, nici orar, nici rezervări. În loc ca fiecare pagină să
 * descopere singură eroarea (și să afișeze liste goale fără explicație), `AppShell` folosește acest hook
 * o singură dată și, dacă e cazul, afișează doar un banner.
 *
 * CUM AFLĂ?
 * Se abonează la detaliile căminului (aceleași date din cache folosite de restul aplicației, deci fără
 * cerere în plus). Căminul e considerat inactiv dacă:
 * - serverul refuză detaliile cu `InactiveCamin` (sau `NonExistentCamin`, cum răspundea backendul înainte); sau
 * - detaliile vin cu `isActive: false` (de exemplu, live, chiar în momentul dezactivării).
 * Super adminul vede mereu căminul, ca să-l poată administra și reactiva.
 *
 * Reactivarea ajunge tot live: serverul trimite noile detalii pe topic-ul `config`, iar `socket.js`
 * cere din nou detaliile căminului.
 */
import { useEffect, useState } from 'react';
import { caminApi } from '@/api/caminApi';
import { useSession } from '@/context/SessionProvider';
import { logError } from '@/utils/logger';

/** Codurile de eroare care înseamnă „spălătoria acestui cămin nu poate fi folosită”. */
const INACTIVE_CODES = new Set(['InactiveCamin', 'NonExistentCamin']);

/**
 * @returns {'loading' | 'active' | 'inactive'}
 */
export function useCaminStatus() {
  const { activeCamin, isSuperAdmin } = useSession();
  const [state, setState] = useState({ camin: null, status: 'loading' });

  useEffect(() => {
    if (!activeCamin) return undefined;
    const unsubscribe = caminApi.subscribe(
      (camin) => setState({ camin: activeCamin, status: camin?.isActive === false ? 'inactive' : 'active' }),
      (error) => {
        if (INACTIVE_CODES.has(error?.code)) {
          setState({ camin: activeCamin, status: 'inactive' });
          return;
        }
        logError('camin:status', error);
        setState({ camin: activeCamin, status: 'active' });
      }
    );
    return () => unsubscribe();
  }, [activeCamin]);

  if (isSuperAdmin) return 'active';
  return state.camin === activeCamin ? state.status : 'loading';
}
