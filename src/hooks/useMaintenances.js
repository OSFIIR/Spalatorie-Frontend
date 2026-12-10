/**
 * @fileoverview Hook-ul prin care componentele citesc mentenanțele din `MaintenancesProvider`.
 *
 * DE CE E CONTEXTUL CREAT AICI ȘI NU ÎN PROVIDER?
 * Regula Vite pentru reîncărcarea rapidă (Fast Refresh) cere ca un fișier `.jsx` să exporte doar componente.
 * Contextul și hook-ul nu sunt componente, așa că stau într-un fișier `.js` separat, ca `useBookings.js`.
 */
import { createContext, useContext, useMemo } from 'react';

/**
 * Valoarea contextului e direct lista de mentenanțe. Lista goală implicită e folosită doar dacă o componentă
 * e randată în afara providerului (de exemplu în teste).
 *
 * @type {import('react').Context<object[]>}
 */
export const MaintenancesContext = createContext([]);

/**
 * Mentenanțele căminului activ.
 *
 * @param {string} [machineId] Dacă e dat, întoarce doar mentenanțele care includ mașina asta (ex. `M1`).
 *   Fără el, întoarce toată lista (folosit de panoul de admin).
 * @returns {object[]} Lista de mentenanțe (vezi `maintenanceApi` pentru forma unei mentenanțe).
 *
 * @example
 * const maintenances = useMaintenances(machine.id);
 */
export function useMaintenances(machineId) {
  const all = useContext(MaintenancesContext);

  // `useMemo`: filtrăm din nou doar când se schimbă lista sau mașina, nu la fiecare randare.
  return useMemo(
    () => (machineId ? all.filter((m) => m.machineIds.includes(machineId)) : all),
    [all, machineId]
  );
}
