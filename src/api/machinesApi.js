import { caminApi } from "./caminApi";

export const toMachines = (camin) => {
  const machines = [];
  for (let n = 1; n <= camin.nrMasini; n++) {
    machines.push({ id: `M${n}`, name: `Mașina ${n}`, type: "washer", enabled: true });
  }
  for (let n = 1; n <= camin.nrUscatoare; n++) {
    machines.push({ id: `U${n}`, name: `Uscător ${n}`, type: "dryer", enabled: true });
  }
  return machines;
};

export const machinesApi = {
  syncCounts(washerCount, dryerCount) {
    return caminApi.update({ nrMasini: washerCount, nrUscatoare: dryerCount });
  },
};
