import { ApiError } from '@/core/http/errors';
import { MAX_MACHINES } from '@/core/features';
import { subscribeActiveCamin, updateActiveCamin } from '@/features/camin/caminApi';

const range = (count) => Array.from({ length: Math.max(0, Number(count) || 0) }, (_, i) => i + 1);

const toMachines = (camin) => [
  ...range(camin?.nrMasini).map((n) => ({ id: `M${n}`, name: `Mașina ${n}`, type: 'washer', enabled: true })),
  ...range(camin?.nrUscatoare).map((n) => ({ id: `U${n}`, name: `Uscător ${n}`, type: 'dryer', enabled: true })),
];

const isValidCount = (value, min) => Number.isInteger(value) && value >= min && value <= MAX_MACHINES;

export const machinesApi = {
  subscribe(onData, onError) {
    return subscribeActiveCamin((camin) => onData(toMachines(camin)), onError);
  },

  async setEnabled() {
    throw new ApiError(501, 'NOT_SUPPORTED');
  },

  async syncCounts(washerCount, dryerCount) {
    if (!isValidCount(washerCount, 1) || !isValidCount(dryerCount, 0)) {
      throw new ApiError(422, 'INVALID_REQUEST');
    }
    await updateActiveCamin({ nrMasini: washerCount, nrUscatoare: dryerCount });
  },
};
