/**
 * @fileoverview Secțiunea „Mentenanțe”: formularul de mentenanță și cele trei coloane (active,
 * în mentenanță, oprite).
 */
import { useEffect, useRef } from 'react';
import MachineIcon from '@/components/machines/MachineIcon/MachineIcon';
import { features } from '@/config/features';
import { formatClock } from '@/models/settingsModel';
import { FiClock, FiPlus, FiTool, FiTrash2, FiX } from 'react-icons/fi';
import { formatMaintDateRange } from '../adminHelpers';
import { t } from '@/i18n/i18n';
import { KanbanPlaceholder } from '../cards/KanbanCardSkeleton';
import { Val } from '@/components/ui/Skeleton/Skeleton';

/**
 * @param {{ admin: object }} props Starea și acțiunile panoului, adunate în `AdminPanel.jsx`.
 * @returns {import('react').JSX.Element}
 */
export default function MachinesSection({ admin }) {
  const {
    activeMachinesList,
    addingMaint,
    allMaintSelected,
    deletingMaintId,
    disabledMachinesList,
    handleAddMaintenance,
    handleSelectAllMaintSlots,
    machines,
    machinesMap,
    machinesMobileCol,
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
    maintenances,
    maintenanceNowById,
    openMaintModalForMachine,
    setMachinesMobileCol,
    setMaintEndDate,
    setMaintMachineIds,
    setMaintModalOpen,
    setMaintMotiv,
    setMaintSendEmail,
    setMaintStartDate,
    setMaintToDelete,
    toggleMaintTime,
    caminLoading,
  } = admin;

  const maintFormRef = useRef(null);
  useEffect(() => {
    if (!maintModalOpen) return undefined;
    const frame = requestAnimationFrame(() => {
      maintFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [maintModalOpen, maintScrollTrigger]);

  return (
    <>
      <div className="adm__content" data-tutorial="admin-machine-tabs">
        {/* Formular pliabil pentru adăugare mentenanță */}
        {features.maintenance && maintModalOpen && (
          <section ref={maintFormRef} className="adm__panel-card">
            <div className="adm__panel-card-head">
              <h2 className="adm__card-heading">{t('Adaugă interval de mentenanță')}</h2>
              <button
                type="button"
                onClick={() => setMaintModalOpen(false)}
                className="adm__icon-btn"
                aria-label={t('Închide formularul')}
              >
                <FiX size={18} />
              </button>
            </div>

            <div className="adm__two-cols">
              <div className="adm__field">
                <label htmlFor="maint-start-date" className="adm__label">
                  {t('DATA START')}
                </label>
                <input
                  id="maint-start-date"
                  type="date"
                  value={maintStartDate}
                  onChange={(e) => {
                    setMaintStartDate(e.target.value);
                    if (maintEndDate && e.target.value && maintEndDate < e.target.value) {
                      setMaintEndDate(e.target.value);
                    }
                  }}
                  className="adm__input"
                />
              </div>

              <div className="adm__field">
                <label htmlFor="maint-end-date" className="adm__label">
                  {t('DATA SFÂRȘIT (OPȚIONAL)')}
                </label>
                <input
                  id="maint-end-date"
                  type="date"
                  min={maintStartDate || undefined}
                  value={maintEndDate}
                  onChange={(e) => setMaintEndDate(e.target.value)}
                  className="adm__input"
                />
              </div>
            </div>

            <div className="adm__maint-slots-bar">
              <span className="adm__maint-slots-label">{t('Mașini de spălat și uscătoare afectate:')}</span>
            </div>

            <div className="adm__maint-slots-grid">
              {machines.map((m) => {
                const selected = maintMachineIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() =>
                      setMaintMachineIds((prev) =>
                        prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id],
                      )
                    }
                    className={`adm__maint-slot ${selected ? 'adm__maint-slot--selected' : ''}`}
                  >
                    {m.id}
                  </button>
                );
              })}
            </div>

            <div className="adm__maint-slots-bar">
              <span className="adm__maint-slots-label">{t('Alege intervalul orar:')}</span>
              <button type="button" onClick={handleSelectAllMaintSlots} className="adm__pill">
                {allMaintSelected ? t('Deselectează tot') : t('Selectează toată ziua')}
              </button>
            </div>

            <p className="adm__maint-hint">
              {!maintRange
                ? t('Apasă ora de început, apoi ora de final.')
                : t('Interval ales: {start} – {end}', {
                    start: formatClock(maintRange.startMinutes),
                    end: formatClock(maintRange.endMinutes),
                  }) + (maintSelectedTimes.length === 1 ? '. ' + t('Apasă altă oră ca să îl extinzi.') : '')}
            </p>

            <div className="adm__maint-slots-grid">
              {maintTimeOptions.map((m) => {
                const selected = maintSelectedTimes.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleMaintTime(m)}
                    className={`adm__maint-slot ${selected ? 'adm__maint-slot--selected' : ''}`}
                  >
                    {formatClock(m)}
                  </button>
                );
              })}
            </div>

            <div className="adm__field">
              <label htmlFor="maint-motiv" className="adm__label">
                MOTIV (6–500 CARACTERE)
              </label>
              <textarea
                id="maint-motiv"
                rows={3}
                maxLength={500}
                value={maintMotiv}
                onChange={(e) => setMaintMotiv(e.target.value)}
                placeholder={t('De exemplu: înlocuirea pompei de evacuare')}
                className="adm__input adm__textarea"
              />
            </div>

            <label className="adm__checkbox-label">
              <input type="checkbox" checked={maintSendEmail} onChange={(e) => setMaintSendEmail(e.target.checked)} />
              <span>{t('Anunță pe email toți studenții aprobați din cămin')}</span>
            </label>

            <div className="adm__panel-card-foot">
              {/* Fără buton „Anulează”: formularul se închide din X-ul de sus. */}
              <button
                type="button"
                onClick={handleAddMaintenance}
                disabled={
                  addingMaint || maintMachineIds.length === 0 || !maintStartDate || maintSelectedTimes.length === 0
                }
                className="adm__btn adm__btn--primary"
              >
                {addingMaint ? t('Se adaugă...') : t('Salvează Mentenanța')}
              </button>
            </div>
          </section>
        )}

        {/* Selector mobil */}
        <div className="adm__mobile-section-bar">
          <h2 className="adm__mobile-section-title">{t('Echipamente')}</h2>
          <div className="adm__mobile-seg" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={machinesMobileCol === 'active'}
              onClick={() => setMachinesMobileCol('active')}
              className={`adm__mobile-seg-btn ${machinesMobileCol === 'active' ? 'adm__mobile-seg-btn--active' : ''}`}
            >
              Active ({activeMachinesList.length})
            </button>
            {features.maintenance && (
              <button
                type="button"
                role="tab"
                aria-selected={machinesMobileCol === 'maint'}
                onClick={() => setMachinesMobileCol('maint')}
                className={`adm__mobile-seg-btn ${machinesMobileCol === 'maint' ? 'adm__mobile-seg-btn--active' : ''}`}
                data-tutorial="admin-maintenance-tab"
              >
                Mentenanță ({maintenances.length})
              </button>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={machinesMobileCol === 'stopped'}
              onClick={() => setMachinesMobileCol('stopped')}
              className={`adm__mobile-seg-btn ${machinesMobileCol === 'stopped' ? 'adm__mobile-seg-btn--active' : ''}`}
            >
              Oprite ({disabledMachinesList.length})
            </button>
          </div>
        </div>

        <div className="adm__kanban">
          {/* Coloana 1: Echipamente Active */}
          <div className={`adm__kanban-col ${machinesMobileCol !== 'active' ? 'adm__kanban-col--mobile-hidden' : ''}`}>
            <div className="adm__kanban-head">
              <span className="adm__shape adm__shape--circle-mint" />
              <h2 className="adm__kanban-title">{t('Mașini Active')}</h2>
              <span className="adm__kanban-count">
                <Val loading={caminLoading} width="1rem">
                  {activeMachinesList.length}
                </Val>
              </span>
            </div>

            <div className="adm__kanban-list">
              {activeMachinesList.length === 0 ? (
                <KanbanPlaceholder loading={caminLoading} kind="machine" count={3} accentClass="adm__kcard--mint">
                  {t('Nicio mașină activă.')}
                </KanbanPlaceholder>
              ) : (
                activeMachinesList.map((m) => {
                  const isDryer = m.type === 'dryer';
                  return (
                    <article key={m.id} className="adm__kcard adm__kcard--mint">
                      <div className="adm__kcard-top">
                        <div className="adm__kcard-machine-head">
                          <span className="adm__kcard-icon">
                            <MachineIcon type={m.type} size={20} />
                          </span>
                          <div>
                            <h3 className="adm__kcard-title">{m.name}</h3>
                            <span
                              className={`adm__kcard-tag ${isDryer ? 'adm__kcard-tag--pink' : 'adm__kcard-tag--cyan'}`}
                            >
                              {isDryer ? t('Uscător') : t('Mașină de spălat')}
                            </span>
                          </div>
                        </div>
                      </div>

                      <p className="adm__kcard-desc">
                        {t('Disponibilă în calendarul de rezervări pentru toți studenții.')}
                      </p>

                      {features.maintenance && (
                        <div className="adm__kcard-btns">
                          <button
                            type="button"
                            onClick={() => openMaintModalForMachine(m.id)}
                            className="adm__kcard-btn adm__kcard-btn--ghost"
                          >
                            <FiTool size={13} />
                            {t('Mentenanță')}
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </div>

          {/* Coloana 2: Intervale Mentenanță */}
          {features.maintenance && (
            <div className={`adm__kanban-col ${machinesMobileCol !== 'maint' ? 'adm__kanban-col--mobile-hidden' : ''}`}>
              <div className="adm__kanban-head">
                <span className="adm__shape adm__shape--triangle-purple" />
                <h2 className="adm__kanban-title">{t('Intervale Mentenanță')}</h2>
                {features.maintenanceList && <span className="adm__kanban-count">{maintenances.length}</span>}
              </div>

              <button
                type="button"
                onClick={() => (maintModalOpen ? setMaintModalOpen(false) : openMaintForm())}
                className="adm__kanban-add"
                data-tutorial="admin-maintenance-action"
              >
                <FiPlus size={16} />
                <span>{t('Adaugă interval mentenanță')}</span>
              </button>

              <div className="adm__kanban-list">
                {!features.maintenanceList ? (
                  <div className="adm__kanban-empty">
                    {t(
                      'Poți adăuga intervale de mentenanță din butonul de mai sus. Programările noi peste interval vor fi blocate automat.',
                    )}
                  </div>
                ) : maintenances.length === 0 ? (
                  <div className="adm__kanban-empty">
                    {t('Nu există intervale de mentenanță. Apasă pe + pentru a adăuga.')}
                  </div>
                ) : (
                  maintenances.map((item) => {
                    /* O mentenanță poate cuprinde mai multe aparate (ex. M1 și U2), deci le afișăm pe toate,
                       cu numele lor din listă când îl avem, altfel cu id-ul. */
                    const machineNames = item.machineIds.map((id) => machinesMap[id]?.name ?? id).join(', ');
                    return (
                      <article key={item.id} className="adm__kcard adm__kcard--purple">
                        <div className="adm__kcard-top">
                          <div>
                            <h3 className="adm__kcard-title">{machineNames}</h3>
                            <span className="adm__kcard-tag adm__kcard-tag--purple">{t('Mentenanță programată')}</span>
                          </div>
                          <button
                            type="button"
                            disabled={deletingMaintId === item.id}
                            onClick={() => setMaintToDelete(item)}
                            className="adm__kcard-btn adm__kcard-btn--danger"
                          >
                            <FiTrash2 size={13} />
                            {t('Șterge')}
                          </button>
                        </div>

                        <p className="adm__kcard-desc">
                          {t('Perioada:')} <strong>{formatMaintDateRange(item.startDate, item.endDate)}</strong>
                        </p>

                        <div className="adm__kcard-meta">
                          <span className="adm__kcard-meta-item">
                            <FiClock size={14} />
                            {formatClock(item.startMinutes)} – {formatClock(item.endMinutes)}
                          </span>
                        </div>

                        {item.reason && (
                          <p className="adm__kcard-desc">
                            {t('Motiv:')} <strong>{item.reason}</strong>
                          </p>
                        )}
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Coloana 3: Mașini Dezactivate / Oprite */}
          <div className={`adm__kanban-col ${machinesMobileCol !== 'stopped' ? 'adm__kanban-col--mobile-hidden' : ''}`}>
            <div className="adm__kanban-head">
              <span className="adm__shape adm__shape--square-red" />
              <h2 className="adm__kanban-title">{t('Mașini Oprite')}</h2>
              <span className="adm__kanban-count">
                <Val loading={caminLoading} width="1rem">
                  {disabledMachinesList.length}
                </Val>
              </span>
            </div>

            <div className="adm__kanban-list">
              {disabledMachinesList.length === 0 ? (
                <KanbanPlaceholder loading={caminLoading} kind="machine" count={1} accentClass="adm__kcard--stopped">
                  {t('Toate mașinile sunt funcționale în acest moment.')}
                </KanbanPlaceholder>
              ) : (
                disabledMachinesList.map((m) => {
                  // Mentenanța care oprește aparatul acum. Lipsește doar dacă aparatul e dezactivat de tot.
                  const activeMaint = maintenanceNowById[m.id];
                  return (
                    <article key={m.id} className="adm__kcard adm__kcard--stopped">
                      <div className="adm__kcard-top">
                        <div className="adm__kcard-machine-head">
                          <span className="adm__kcard-icon">
                            <MachineIcon type={m.type} size={20} />
                          </span>
                          <div>
                            <h3 className="adm__kcard-title">{m.name}</h3>
                            <span className="adm__kcard-tag adm__kcard-tag--red">
                              {activeMaint ? t('În mentenanță') : t('Dezactivată')}
                            </span>
                          </div>
                        </div>
                      </div>

                      <p className="adm__kcard-desc">
                        {activeMaint
                          ? t('Oprită până la {time} pentru mentenanță. Nu se pot face rezervări în acest interval.', {
                              time: formatClock(activeMaint.endMinutes),
                            })
                          : t('Oprită temporar. Nu se pot efectua rezervări noi pe această mașină.')}
                      </p>
                      {activeMaint?.reason && (
                        <p className="adm__kcard-desc">
                          <strong>{t('Motiv:')}</strong> {activeMaint.reason}
                        </p>
                      )}

                      {features.maintenance && !activeMaint && (
                        <div className="adm__kcard-btns">
                          <button
                            type="button"
                            onClick={() => openMaintModalForMachine(m.id)}
                            className="adm__kcard-btn adm__kcard-btn--ghost"
                          >
                            <FiTool size={13} />
                            {t('Mentenanță')}
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
