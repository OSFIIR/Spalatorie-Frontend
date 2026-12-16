/**
 * @fileoverview Secțiunea „Setări”: valorile salvate, ciorna din formular și salvarea.
 *
 * Ciorna (`draft`) e `null` cât timp adminul n-a schimbat nimic; atunci afișăm valorile salvate (`saved`).
 * „Salvează” trimite întâi numărul de mașini (dacă s-a schimbat), apoi restul setărilor.
 */
import { useState, useMemo } from 'react';
import { settingsApi } from '@rares/api/caminApi';
import { userMessage } from '@rares/api/errors';
import { machinesApi } from '@rares/api/machinesApi';
import { useSettings } from '@rares/hooks/useSettings';
import { SLOT_MINUTES, validateSettings } from '@rares/models/settingsModel';
import { logError } from '@rares/utils/logger';
import { addDays, format } from 'date-fns';
import { toast_error, toast_success } from '@rares/utils/Toasts';
import { t } from '@rares/i18n/i18n';

/**
 * @param {object} deps
 * @returns {object} Starea și acțiunile, citite de secțiunile panoului din obiectul `admin`.
 */
export function useAdminSettings({ machines }) {
  const {
    openMinutes,
    closeMinutes,
    maxSlots,
    maxWasherSlotsPerDay,
    maxDryerSlotsPerDay,
    blockPastSlots,
    maxAdvanceDays,
    dryerStyle,
    loading,
  } = useSettings();

  const saved = useMemo(
    () => ({
      openMinutes,
      closeMinutes,
      maxSlots,
      maxWasherSlotsPerDay,
      maxDryerSlotsPerDay,
      blockPastSlots,
      maxAdvanceDays,
      dryerStyle,
    }),
    [
      openMinutes,
      closeMinutes,
      maxSlots,
      maxWasherSlotsPerDay,
      maxDryerSlotsPerDay,
      blockPastSlots,
      maxAdvanceDays,
      dryerStyle,
    ],
  );

  const [draft, setDraft] = useState(null);
  const [washerCountDraft, setWasherCountDraft] = useState(null);
  const [dryerCountDraft, setDryerCountDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  /** Mesajul „Nu s-a salvat” de sub setări, după o salvare eșuată (`null` = nicio eroare). */
  const [saveError, setSaveError] = useState(null);

  const activeDraft = draft ?? saved;

  const savedWasherCount = machines.filter((m) => m.type === 'washer').length;
  const savedDryerCount = machines.filter((m) => m.type === 'dryer').length;

  const activeWasherCount = washerCountDraft ?? savedWasherCount;
  const activeDryerCount = dryerCountDraft ?? savedDryerCount;

  const totalSlots = (activeDraft.closeMinutes - activeDraft.openMinutes) / SLOT_MINUTES;
  const countsDirty = activeWasherCount !== savedWasherCount || activeDryerCount !== savedDryerCount;
  const dirty =
    countsDirty ||
    activeDraft.openMinutes !== saved.openMinutes ||
    activeDraft.closeMinutes !== saved.closeMinutes ||
    activeDraft.maxSlots !== saved.maxSlots ||
    activeDraft.maxWasherSlotsPerDay !== saved.maxWasherSlotsPerDay ||
    activeDraft.maxDryerSlotsPerDay !== saved.maxDryerSlotsPerDay ||
    activeDraft.blockPastSlots !== saved.blockPastSlots ||
    activeDraft.maxAdvanceDays !== saved.maxAdvanceDays ||
    activeDraft.dryerStyle !== saved.dryerStyle;
  const error = validateSettings(activeDraft);

  const patch = (changes) => {
    setSaveError(null);
    setDraft((d) => {
      const base = d ?? saved;
      const next = { ...base, ...changes };
      const total = (next.closeMinutes - next.openMinutes) / SLOT_MINUTES;
      next.maxSlots = Math.max(1, Math.min(next.maxSlots, total));
      next.maxWasherSlotsPerDay = Math.max(1, Math.min(next.maxWasherSlotsPerDay, total));
      next.maxDryerSlotsPerDay = Math.max(1, Math.min(next.maxDryerSlotsPerDay, total));
      return next;
    });
  };

  /**
   * Setările de trimis la server. Limita uscătoarelor (`dryerMaxInt`) o trimitem doar dacă există uscătoare:
   * fără ele nu are sens, iar serverul o ignoră oricum.
   *
   * @param {typeof saved} values
   */
  const toSave = (values) => ({
    ...values,
    maxDryerSlotsPerDay: activeDryerCount > 0 ? values.maxDryerSlotsPerDay : undefined,
  });

  const handleToggleBlockPast = async () => {
    const nextVal = !activeDraft.blockPastSlots;
    const nextDraft = { ...activeDraft, blockPastSlots: nextVal };
    setDraft(nextDraft);
    setSaveError(null);
    try {
      await settingsApi.update(toSave(nextDraft));
      toast_success(
        nextVal ? t('Blocarea orelor trecute a fost activată.') : t('Blocarea orelor trecute a fost dezactivată.'),
      );
    } catch (err) {
      logError('settings:blockPast', err);
      const message = userMessage(err);
      toast_error(message);
      setSaveError(message);
    }
  };

  const handleSave = async () => {
    if (error || !dirty || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      if (countsDirty) {
        await machinesApi.syncCounts(activeWasherCount, activeDryerCount);
      }
      await settingsApi.update(toSave(activeDraft));
      setDraft(null);
      setWasherCountDraft(null);
      setDryerCountDraft(null);
      toast_success(t('Setările au fost salvate.'));
    } catch (err) {
      logError('settings:update', err);
      const message = userMessage(err);
      toast_error(message);
      setSaveError(message);
    } finally {
      setSaving(false);
    }
  };

  const maxDateLabel = format(
    addDays(
      new Date(),
      Number.isInteger(activeDraft.maxAdvanceDays) && activeDraft.maxAdvanceDays >= 1 ? activeDraft.maxAdvanceDays : 1,
    ),
    'dd/MM/yyyy',
  );

  return {
    activeDraft,
    activeDryerCount,
    activeWasherCount,
    blockPastSlots,
    closeMinutes,
    countsDirty,
    dirty,
    draft,
    dryerCountDraft,
    dryerStyle,
    error,
    handleSave,
    handleToggleBlockPast,
    loading,
    maxAdvanceDays,
    maxDateLabel,
    maxDryerSlotsPerDay,
    maxSlots,
    maxWasherSlotsPerDay,
    openMinutes,
    patch,
    saveError,
    saved,
    savedDryerCount,
    savedWasherCount,
    saving,
    setDraft,
    setDryerCountDraft,
    setSaving,
    setWasherCountDraft,
    totalSlots,
    washerCountDraft,
  };
}
