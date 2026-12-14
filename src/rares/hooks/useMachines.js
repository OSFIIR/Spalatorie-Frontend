import { useMemo } from 'react';
import { useCamin } from './useCamin';
import { toMachines } from '@rares/api/machinesApi';

export function useMachines() {
  const { camin, loading } = useCamin();

  return useMemo(() => {
    const machines = camin ? toMachines(camin) : [];
    const machinesById = Object.fromEntries(machines.map((m) => [m.id, m]));
    return { machines, machinesById, loading };
  }, [camin, loading]);
}
