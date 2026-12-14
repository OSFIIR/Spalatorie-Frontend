import { useCamin } from './useCamin';
import { toSettings } from '@rares/api/caminApi';
import { DEFAULT_SETTINGS } from '@rares/models/settingsModel';

export function useSettings() {
  const { camin, loading } = useCamin();
  const settings = camin ? toSettings(camin) : DEFAULT_SETTINGS;
  return { ...settings, loading };
}
