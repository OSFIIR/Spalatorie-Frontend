/**
 * @fileoverview Acțiunile de confidențialitate disponibile din profil: export și ștergere cont.
 */
import { useState } from 'react';
import { FiDownload, FiShield, FiTrash2 } from 'react-icons/fi';
import { authApi } from '@/api/authApi';
import { userMessage } from '@/api/errors';
import { logError } from '@/utils/logger';
import { useSession } from '@/context/SessionProvider';

const downloadJson = (data) => {
  if (!data || typeof data !== 'object') {
    throw new Error('Serverul a returnat un export de date invalid.');
  }

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `datele-mele-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const AccountDataCard = () => {
  const { user, handleSelfDeleted } = useSession();
  const [confirmEmail, setConfirmEmail] = useState('');
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [status, setStatus] = useState(null);
  const busy = exporting || deleting;
  const canDelete = user?.role !== 'SUPER_ADMIN';
  const emailMatches = confirmEmail.trim() === user?.email;

  const handleExport = async () => {
    if (busy) return;
    setExporting(true);
    setStatus(null);
    try {
      const data = await authApi.exportMyData();
      downloadJson(data);
      setStatus({ type: 'ok', text: 'Fișierul cu datele tale a fost descărcat.' });
    } catch (error) {
      logError('profile:export-data', error);
      setStatus({ type: 'error', text: userMessage(error) });
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async (event) => {
    event.preventDefault();
    if (busy || !emailMatches || !canDelete) return;

    setDeleting(true);
    setStatus(null);
    try {
      const deleted = await authApi.deleteMyData(confirmEmail.trim());
      if (deleted !== true) throw new Error('Serverul nu a confirmat ștergerea contului.');
      handleSelfDeleted();
    } catch (error) {
      logError('profile:delete-data', error);
      setStatus({ type: 'error', text: userMessage(error) });
      setDeleting(false);
    }
  };

  return (
    <section className="profile-page__card profile-page__data-card">
      <h3 className="profile-page__card-title">
        <FiShield size={18} aria-hidden="true" />
        Datele tale
      </h3>

      <div className="profile-page__privacy-action">
        <div>
          <h4>Descarcă o copie</h4>
          <p>Exportă profilul și toate programările tale într-un fișier JSON.</p>
        </div>
        <button
          type="button"
          className="profile-page__btn profile-page__btn--secondary"
          disabled={busy}
          onClick={handleExport}
        >
          <FiDownload size={17} aria-hidden="true" />
          {exporting ? 'Se pregătește...' : 'Descarcă datele'}
        </button>
      </div>

      <form className="profile-page__danger-zone" onSubmit={handleDelete} noValidate>
        <h4><FiTrash2 size={17} aria-hidden="true" /> Șterge contul</h4>
        <p>
          Ștergerea este definitivă și elimină profilul, programările și sesiunile active.
          Confirmă introducând adresa de email asociată contului.
        </p>

        {canDelete ? (
          <>
            <label className="profile-page__confirm-label" htmlFor="delete-account-email">
              Emailul contului
            </label>
            <input
              id="delete-account-email"
              className="profile-page__confirm-input"
              type="email"
              autoComplete="email"
              value={confirmEmail}
              onChange={(event) => {
                setConfirmEmail(event.target.value);
                setStatus(null);
              }}
              disabled={busy}
            />
            <button
              type="submit"
              className="profile-page__btn profile-page__btn--danger"
              disabled={!emailMatches || busy}
            >
              {deleting ? 'Se șterge contul...' : 'Șterge definitiv contul'}
            </button>
          </>
        ) : (
          <p className="profile-page__status profile-page__status--error">
            Ștergerea contului de super administrator nu este disponibilă aici.
          </p>
        )}
      </form>

      {status && (
        <p role={status.type === 'error' ? 'alert' : 'status'} className={`profile-page__status profile-page__status--${status.type}`}>
          {status.text}
        </p>
      )}
    </section>
  );
};

export default AccountDataCard;
