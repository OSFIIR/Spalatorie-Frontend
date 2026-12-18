/**
 * @fileoverview Ferestrele de confirmare ale panoului: mutarea și ștergerea unui utilizator, conflictele
 * mentenanței cu programările și ștergerea unei mentenanțe.
 */
import ConfirmDialog from '@/components/ui/ConfirmDialog/ConfirmDialog';
import { formatClock } from '@/models/settingsModel';
import MoveUserDialog from '../dialogs/MoveUserDialog';
import { formatMaintDateRange } from '../adminHelpers';
import { toast_success } from '@/utils/Toasts';
import { t } from '@/i18n/i18n';

/**
 * @param {{ admin: object }} props Starea și acțiunile panoului, adunate în `AdminPanel.jsx`.
 * @returns {import('react').JSX.Element}
 */
export default function AdminDialogs({ admin }) {
  const {
    addingMaint,
    busyUserId,
    deleteError,
    deletingMaintId,
    deletingUser,
    handleDeleteMaintenance,
    handleDeleteUser,
    machinesMap,
    maintConflicts,
    maintDeleteError,
    maintToDelete,
    movingUser,
    saveMaintenance,
    setDeletingUser,
    setMaintConflicts,
    setMaintDeleteError,
    setMaintToDelete,
    setMovingUser,
  } = admin;

  return (
    <>
      {movingUser && (
        <MoveUserDialog
          user={movingUser}
          onClose={() => setMovingUser(null)}
          onMoved={(text) => {
            setMovingUser(null);
            toast_success(text);
          }}
        />
      )}

      {deletingUser && (
        <ConfirmDialog
          title={t('Ștergi utilizatorul?')}
          text={t('Contul și toate programările lui se șterg definitiv. Acțiunea nu poate fi anulată.')}
          confirmLabel={t('Da, șterge')}
          danger
          busy={busyUserId === deletingUser.id}
          error={deleteError}
          onConfirm={handleDeleteUser}
          onClose={() => setDeletingUser(null)}
          details={[
            { label: t('Nume'), value: deletingUser.name },
            { label: t('Email'), value: deletingUser.email },
            { label: t('Camera'), value: deletingUser.room || '—' },
          ]}
        />
      )}

      {maintConflicts && (
        <ConfirmDialog
          title={
            maintConflicts.list.length === 1
              ? t('Mentenanța anulează o programare')
              : t('Mentenanța anulează {count} programări', { count: maintConflicts.list.length })
          }
          text={t(
            'Programările de mai jos se suprapun cu mentenanța și vor fi anulate. Fiecare student primește un email cu motivul.',
          )}
          confirmLabel={t('Anulează-le și salvează')}
          danger
          busy={addingMaint}
          onConfirm={() => saveMaintenance(maintConflicts.input)}
          onClose={() => setMaintConflicts(null)}
        >
          <ul className="adm__conflicts">
            {maintConflicts.list.map((c) => (
              <li key={c.id} className="adm__conflicts-item">
                <span>
                  {c.userName || 'Student'}
                  {c.room && <span className="adm__conflicts-muted">, camera {c.room}</span>}
                </span>
                <span className="adm__conflicts-muted">
                  {machinesMap[c.machineId]?.name ?? c.machineId}, {formatMaintDateRange(c.date)},{' '}
                  {formatClock(c.startMinutes)} – {formatClock(c.endMinutes)}
                </span>
              </li>
            ))}
          </ul>
        </ConfirmDialog>
      )}

      {maintToDelete && (
        <ConfirmDialog
          title={t('Ștergi intervalul de mentenanță?')}
          text={t(
            'Mașinile de spălat și uscătoarele alese redevin rezervabile în acest interval. Programările anulate de mentenanță rămân anulate.',
          )}
          confirmLabel={t('Da, șterge')}
          danger
          busy={deletingMaintId === maintToDelete.id}
          error={maintDeleteError}
          onConfirm={handleDeleteMaintenance}
          onClose={() => {
            setMaintToDelete(null);
            setMaintDeleteError(null);
          }}
          details={[
            {
              label: t('Mașini și uscătoare'),
              value: maintToDelete.machineIds.map((id) => machinesMap[id]?.name ?? id).join(', '),
            },
            { label: t('Perioada'), value: formatMaintDateRange(maintToDelete.startDate, maintToDelete.endDate) },
            {
              label: t('Interval'),
              value: `${formatClock(maintToDelete.startMinutes)} – ${formatClock(maintToDelete.endMinutes)}`,
            },
          ]}
        />
      )}
    </>
  );
}
