/**
 * @fileoverview Hook care dă lista de mașini a căminului activ, mereu actualizată.
 *
 * CE E UN HOOK PERSONALIZAT?
 * O funcție al cărei nume începe cu `use` și care folosește alte hook-uri React (`useState`,
 * `useEffect`...). Îl scrii o dată și îl folosești în orice componentă:
 * `const { machines, loading } = useMachines();` În loc să repetăm în fiecare pagină codul de
 * abonare/dezabonare, el stă aici.
 *
 * TIPARUL ABONARE / DEZABONARE (îl vei vedea peste tot)
 * ```js
 * useEffect(() => {
 *   const unsubscribe = ceva.subscribe(onData);   // la montare: încep să ascult
 *   return () => unsubscribe();                   // la demontare: mă opresc
 * }, []);
 * ```
 * Funcția întoarsă din `useEffect` rulează când componenta dispare de pe ecran. Fără ea, componenta
 * ar continua să primească date după ce nu mai există („memory leak”), iar React ar da avertismente.
 */
import { useEffect, useMemo, useState } from 'react';
import { machinesApi } from '@/api/machinesApi';
import { logError } from '@/utils/logger';

/**
 * @returns {{
 *   machines: Array<{ id: string, name: string, type: 'washer' | 'dryer', enabled: boolean }>,
 *   machinesById: Record<string, { id: string, name: string, type: 'washer' | 'dryer', enabled: boolean }>,
 *   loading: boolean,
 * }} `machinesById` permite căutare rapidă după id: `machinesById.M1`.
 */
export function useMachines() {
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = machinesApi.subscribe(
      (list) => {
        setMachines(list);
        setLoading(false);
      },
      (error) => {
        logError('machines', error);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  /** `useMemo` recalculează dicționarul doar când se schimbă lista, nu la fiecare randare. */
  const machinesById = useMemo(
    () => Object.fromEntries(machines.map((m) => [m.id, m])),
    [machines]
  );

  return { machines, machinesById, loading };
}
