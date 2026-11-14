import { useEffect, useMemo, useState } from 'react';
import { machinesApi } from '../api';
import { logError } from '../utils/logger';

/**
 * Lista mașinilor în timp real, folosită de toate paginile care au nevoie de ea.
 * Returnează { machines, machinesById, loading }.
 */
export function useMachines() {
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // CE SE CERE DE LA BACKEND:
    // - Lista mașinilor în timp real (colecția 'machines'),
    //   cu proprietățile: id, name, type ('washer' | 'dryer') și enabled (boolean)
    // CE SE TRIMITE CĂTRE BACKEND:
    // - Subscripția onSnapshot pe colecția 'machines'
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

  const machinesById = useMemo(
    () => Object.fromEntries(machines.map((m) => [m.id, m])),
    [machines]
  );

  return { machines, machinesById, loading };
}
