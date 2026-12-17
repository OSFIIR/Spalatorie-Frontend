/**
 * @fileoverview Secțiunea „Mașini & Mentenanță”: lista mentenanțelor, formularul de adăugare și ștergerea.
 *
 * Adăugarea are doi pași: întâi întrebăm serverul ce programări s-ar anula; dacă sunt, adminul confirmă
 * într-un dialog, apoi salvăm (`saveMaintenance`).
 */
import { useState, useMemo } from 'react';
import { userMessage } from '@rares/api/errors';
import { maintenanceApi } from '@rares/api/maintenanceApi';
import { useMaintenances } from '@rares/hooks/useMaintenances';
import { DEFAULT_SETTINGS, SLOT_MINUTES } from '@rares/models/settingsModel';
import { logError } from '@rares/utils/logger';
import { format } from 'date-fns';
import { buildMaintenanceRanges } from '../adminHelpers';
import { toast_error, toast_success } from '@rares/utils/Toasts';
import { t } from '@rares/i18n/i18n';

/**
 * @param {object} deps
 * @returns {object} Starea și acțiunile, citite de secțiunile panoului din obiectul `admin`.
 */
export function useAdminMaintenance({ openMinutes, closeMinutes }) {
  const [maintModalOpen, setMaintModalOpen] = useState(false);
  const [maintScrollTrigger, setMaintScrollTrigger] = useState(0);
  const openMaintForm = () => {
    setMaintModalOpen(true);
    setMaintScrollTrigger((n) => n + 1);
  };

  const maintenanceList = useMaintenances();
  const maintenances = useMemo(
    () =>
      [...maintenanceList].sort((a, b) => b.startDate.localeCompare(a.startDate) || b.startMinutes - a.startMinutes),
    [maintenanceList],
  );
  const [maintStartDate, setMaintStartDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [maintEndDate, setMaintEndDate] = useState('');
  const [maintMachineIds, setMaintMachineIds] = useState([]);
  const [maintMotiv, setMaintMotiv] = useState('');
  const [maintSendEmail, setMaintSendEmail] = useState(true);
  const [maintSelectedTimes, setMaintSelectedTimes] = useState([]);
  const [addingMaint, setAddingMaint] = useState(false);
  /**
   * Programările pe care le-ar anula mentenanța din formular, găsite la „Salvează”:
   * `{ input, list }`, unde `input` sunt datele formularului (trimise apoi la creare) și `list` programările.
   * Cât timp nu e `null`, e deschis dialogul de confirmare.
   */
  const [maintConflicts, setMaintConflicts] = useState(null);
  const [deletingMaintId, setDeletingMaintId] = useState(null);
  /** Mentenanța pentru care e deschis dialogul „Ștergi intervalul?” (`null` = dialog închis). */
  const [maintToDelete, setMaintToDelete] = useState(null);
  /** Eroarea arătată în dialogul de ștergere a mentenanței, dacă serverul refuză. */
  const [maintDeleteError, setMaintDeleteError] = useState(null);

  const maintTimeOptions = useMemo(() => {
    const start = openMinutes ?? DEFAULT_SETTINGS.openMinutes;
    const end = closeMinutes ?? DEFAULT_SETTINGS.closeMinutes;
    const opts = [];
    for (let m = start; m <= end; m += SLOT_MINUTES) {
      opts.push(m);
    }
    return opts;
  }, [openMinutes, closeMinutes]);

  const toggleMaintTime = (minutes) => {
    setMaintSelectedTimes((prev) => {
      if (prev.length === 1 && prev[0] === minutes) return [];
      if (prev.length !== 1) return [minutes];
      const lo = Math.min(prev[0], minutes);
      const hi = Math.max(prev[0], minutes);
      return maintTimeOptions.filter((m) => m >= lo && m <= hi);
    });
  };

  const maintRange = buildMaintenanceRanges(maintSelectedTimes, closeMinutes)[0] ?? null;

  const allMaintSelected = maintTimeOptions.length > 0 && maintTimeOptions.every((m) => maintSelectedTimes.includes(m));

  const handleSelectAllMaintSlots = () => {
    if (allMaintSelected) {
      setMaintSelectedTimes([]);
    } else {
      setMaintSelectedTimes([...maintTimeOptions]);
    }
  };

  const handleAddMaintenance = async () => {
    if (addingMaint) return;

    if (!maintStartDate) {
      toast_error(t('Selectează data de început pentru mentenanță.'));
      return;
    }
    if (maintEndDate && maintEndDate < maintStartDate) {
      toast_error(t('Data de sfârșit nu poate fi înaintea datei de început.'));
      return;
    }
    if (maintMachineIds.length === 0) {
      toast_error(t('Selectează cel puțin un aparat pentru mentenanță.'));
      return;
    }
    const ranges = buildMaintenanceRanges(maintSelectedTimes, closeMinutes);
    if (ranges.length === 0) {
      toast_error(t('Selectează cel puțin un interval orar.'));
      return;
    }
    if (ranges.length > 1) {
      toast_error(t('Selectează un singur interval orar continuu.'));
      return;
    }
    const motiv = maintMotiv.trim();
    if (motiv.length < 6 || motiv.length > 500) {
      toast_error(t('Motivul trebuie să aibă între 6 și 500 de caractere.'));
      return;
    }

    const input = {
      machineIds: maintMachineIds,
      startDate: maintStartDate,
      endDate: maintEndDate || maintStartDate,
      startMinutes: ranges[0].startMinutes,
      endMinutes: ranges[0].endMinutes,
      motiv,
      sendEmail: maintSendEmail,
    };

    /* Pasul 1: întrebăm serverul ce programări s-ar anula. Dacă nu e niciuna, salvăm direct;
       altfel deschidem dialogul și salvăm abia după confirmare (pasul 2, `saveMaintenance`). */
    setAddingMaint(true);
    try {
      const conflicts = await maintenanceApi.previewConflicts(input);
      if (conflicts.length > 0) {
        setMaintConflicts({ input, list: conflicts });
        setAddingMaint(false);
        return;
      }
    } catch (err) {
      logError('admin:maintenance-preview', err);
      toast_error(userMessage(err));
      setAddingMaint(false);
      return;
    }
    await saveMaintenance(input);
  };

  /**
   * Pasul 2: creează mentenanța. Backendul anulează programările care se suprapun și trimite fiecărui
   * student afectat un email personal, cu motivul. Dacă bifa „Trimite email” e activă, restul căminului
   * primește și anunțul general (cei anulați nu-l mai primesc, au primit deja emailul personal).
   *
   * @param {object} input Datele din formular, aceleași trimise la previzualizare.
   */
  const saveMaintenance = async (input) => {
    setAddingMaint(true);
    try {
      await maintenanceApi.create(input);
      const cancelled = maintConflicts?.list.length ?? 0;
      setMaintConflicts(null);
      setMaintSelectedTimes([]);
      setMaintMachineIds([]);
      setMaintMotiv('');
      setMaintModalOpen(false);
      const cancelledText =
        cancelled > 0
          ? ' ' +
            (cancelled === 1
              ? t('O programare a fost anulată, iar studentul afectat a primit email.')
              : t('{count} programări au fost anulate, iar studenții afectați au primit email.', { count: cancelled }))
          : '';
      toast_success(
        t('Mentenanța a fost adăugată.') +
          cancelledText +
          (input.sendEmail ? ' ' + t('Restul căminului primește anunțul pe email.') : ''),
      );
    } catch (err) {
      logError('admin:maintenance-create', err);
      setMaintConflicts(null);
      toast_error(userMessage(err));
    } finally {
      setAddingMaint(false);
    }
  };

  /**
   * Șterge mentenanța aleasă în dialogul de confirmare. După ștergere, aparatele redevin rezervabile în acel
   * interval, live, pentru toți studenții. Programările anulate de mentenanță NU revin: rămân anulate.
   */
  const handleDeleteMaintenance = async () => {
    const target = maintToDelete;
    if (!target || deletingMaintId) return;
    setDeletingMaintId(target.id);
    setMaintDeleteError(null);
    try {
      await maintenanceApi.remove(target.id);
      setMaintToDelete(null);
      toast_success(t('Intervalul de mentenanță a fost șters.'));
    } catch (err) {
      logError('admin:maintenance-delete', err);
      setMaintDeleteError(userMessage(err));
    } finally {
      setDeletingMaintId(null);
    }
  };

  return {
    addingMaint,
    allMaintSelected,
    deletingMaintId,
    handleAddMaintenance,
    handleDeleteMaintenance,
    handleSelectAllMaintSlots,
    maintConflicts,
    maintDeleteError,
    maintEndDate,
    maintMachineIds,
    maintModalOpen,
    maintScrollTrigger,
    openMaintForm,
    maintMotiv,
    maintRange,
    maintSelectedTimes,
    maintSendEmail,
    maintStartDate,
    maintTimeOptions,
    maintToDelete,
    maintenanceList,
    maintenances,
    saveMaintenance,
    setAddingMaint,
    setDeletingMaintId,
    setMaintConflicts,
    setMaintDeleteError,
    setMaintEndDate,
    setMaintMachineIds,
    setMaintModalOpen,
    setMaintMotiv,
    setMaintSelectedTimes,
    setMaintSendEmail,
    setMaintStartDate,
    setMaintToDelete,
    toggleMaintTime,
  };
}
