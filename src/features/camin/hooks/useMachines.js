import { useEffect, useMemo, useState } from 'react';
import { machinesApi } from '@/features/machines/machinesApi';
import { logError } from '@/core/logger';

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

  const machinesById = useMemo(
    () => Object.fromEntries(machines.map((m) => [m.id, m])),
    [machines]
  );

  return { machines, machinesById, loading };
}
