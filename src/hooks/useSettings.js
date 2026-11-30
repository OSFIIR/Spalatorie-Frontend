/**
 * @fileoverview Hook care dă setările de rezervare ale căminului activ (program, limite, zile în avans).
 *
 * Orice valoare primită de la server e verificată cu `validateSettings`. Dacă lipsește ceva sau datele
 * sunt stricate, folosim valorile implicite, ca orarul să nu se strice niciodată pe ecran.
 * Vezi `useMachines.js` pentru explicația tiparului abonare/dezabonare.
 */
import { useState, useEffect } from 'react';
import { settingsApi } from '@/api/caminApi';
import { DEFAULT_SETTINGS, toDryerStyle, validateSettings } from '@/models/settingsModel';
import { logError } from '@/utils/logger';

/**
 * @returns {typeof DEFAULT_SETTINGS & { loading: boolean }}
 *
 * @example
 * const { openMinutes, closeMinutes, maxSlots, loading } = useSettings();
 */
export function useSettings() {
  const [state, setState] = useState({ ...DEFAULT_SETTINGS, loading: true });

  useEffect(() => {
    const unsubscribe = settingsApi.subscribe(
      (raw) => {
        const fallbackSlots = raw?.maxSlots ?? DEFAULT_SETTINGS.maxSlots;
        const candidate = {
          openMinutes: raw?.openMinutes ?? DEFAULT_SETTINGS.openMinutes,
          closeMinutes: raw?.closeMinutes ?? DEFAULT_SETTINGS.closeMinutes,
          maxSlots: fallbackSlots,
          maxWasherSlotsPerDay: Number.isInteger(raw?.maxWasherSlotsPerDay)
            ? raw.maxWasherSlotsPerDay
            : fallbackSlots,
          maxDryerSlotsPerDay: Number.isInteger(raw?.maxDryerSlotsPerDay)
            ? raw.maxDryerSlotsPerDay
            : fallbackSlots,
          blockPastSlots: typeof raw?.blockPastSlots === 'boolean'
            ? raw.blockPastSlots
            : DEFAULT_SETTINGS.blockPastSlots,
          maxAdvanceDays: Number.isInteger(raw?.maxAdvanceDays) && raw.maxAdvanceDays >= 1 && raw.maxAdvanceDays <= 90
            ? raw.maxAdvanceDays
            : DEFAULT_SETTINGS.maxAdvanceDays,
          dryerStyle: toDryerStyle(raw?.dryerStyle),
        };
        const safe = validateSettings(candidate) ? DEFAULT_SETTINGS : candidate;
        setState({ ...safe, loading: false });
      },
      (error) => {
        logError('settings:read', error);
        setState((s) => ({ ...s, loading: false }));
      }
    );
    return () => unsubscribe();
  }, []);

  return state;
}
