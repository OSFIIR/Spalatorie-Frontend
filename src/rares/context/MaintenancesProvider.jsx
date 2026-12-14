/**
 * @fileoverview Mentenanțele căminului, cerute O SINGURĂ DATĂ și împărțite de toată aplicația.
 *
 * PROBLEMA PE CARE O REZOLVĂ
 * Pe pagina principală fiecare card de mașină (`MachineCard`) își cerea singur mentenanțele:
 * `GET /mentenante/P20/M1`, `GET /mentenante/P20/M2`, ... adică 8 cereri pentru 8 mașini. Orarul
 * (`MachineSchedule`) mai făcea încă una, iar panoul de admin încă una.
 *
 * Acum lista întreagă vine dintr-o singură cerere (`GET /mentenante/P20`) și stă aici, în context.
 * Fiecare componentă își ia din ea doar ce o privește, cu `useMaintenances(machineId)` (vezi
 * `hooks/useMaintenances.js`). Când navighezi între pagini, datele rămân în memorie: nu se mai cer din nou.
 *
 * CUM RĂMÂNE LISTA LA ZI
 * Serverul trimite pe WebSocket (topicul `mentenante`) fiecare mentenanță adăugată sau ștearsă.
 * O aplicăm direct peste listă cu `applyMaintenanceChange`, fără nicio cerere nouă.
 * Mesajul `null` înseamnă „conexiunea a căzut și s-a refăcut, poate am pierdut mesaje”: atunci reîncărcăm
 * lista de la zero (vezi `live/socket.js`).
 *
 * DE CE ȚINEM ȘI NUMELE CĂMINULUI ÎN STARE (`state.camin`)?
 * Dacă super adminul trece în alt cămin, câteva clipe am avea încă lista vechiului cămin. Comparând
 * `state.camin` cu `activeCamin` nu arătăm niciodată mentenanțele altui cămin: până sosește lista nouă,
 * contextul dă o listă goală.
 */
import { useEffect, useState } from 'react';
import { useSession } from '@rares/context/SessionProvider';
import { maintenanceApi, applyMaintenanceChange } from '@rares/api/maintenanceApi';
import { onLive } from '@rares/live/socket';
import { MaintenancesContext } from '@rares/hooks/useMaintenances';
import { logError } from '@rares/utils/logger';

/**
 * Învelește aplicația (în `App.jsx`) și oferă lista de mentenanțe tuturor componentelor din interior.
 *
 * @param {{ children: import('react').ReactNode }} props
 * @returns {import('react').JSX.Element}
 */
export function MaintenancesProvider({ children }) {
  const { activeCamin, isApproved } = useSession();
  const [state, setState] = useState({ camin: null, list: [] });

  useEffect(() => {
    if (!activeCamin || !isApproved) return undefined;

    /** Cere toată lista căminului activ. */
    const load = () => {
      maintenanceApi
        .getAll(activeCamin)
        .then((list) => setState({ camin: activeCamin, list }))
        .catch((err) => logError('maintenances:load', err));
    };

    load();
    return onLive('mentenante', (message) => {
      if (!message) load();
      else setState((s) => ({ ...s, list: applyMaintenanceChange(s.list, message) }));
    });
  }, [activeCamin, isApproved]);

  // Valoarea contextului e direct lista. Altă cerere nu trebuie: lista se ține singură la zi, live.
  const list = state.camin === activeCamin ? state.list : [];

  return <MaintenancesContext.Provider value={list}>{children}</MaintenancesContext.Provider>;
}
