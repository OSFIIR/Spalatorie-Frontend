import { caminApi } from './caminApi';
import { t } from '@rares/i18n/i18n';

export const toMachines = (camin) => {
  const machines = [];
  for (let n = 1; n <= camin.nrMasini; n++) {
    machines.push({
      id: `M${n}`,
      get name() {
        return t('Mașina {n}', { n });
      },
      type: 'washer',
      enabled: true,
    });
  }
  for (let n = 1; n <= camin.nrUscatoare; n++) {
    machines.push({
      id: `U${n}`,
      get name() {
        return t('Uscător {n}', { n });
      },
      type: 'dryer',
      enabled: true,
    });
  }
  return machines;
};

export const machinesApi = {
  syncCounts(washerCount, dryerCount) {
    return caminApi.update({ nrMasini: washerCount, nrUscatoare: dryerCount });
  },
};
