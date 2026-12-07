import { createContext, useContext } from "react";

export const MaintenancesContext = createContext([]);

export function useMaintenances(machineId) {
  const all = useContext(MaintenancesContext);
  return machineId ? all.filter((m) => m.machineIds.includes(machineId)) : all;
}
