/**
 * @fileoverview Cardul unui utilizator în panoul de admin: date de contact și butoanele activare, rol,
 * mutare și ștergere.
 */
import { FiCheck, FiHome, FiMail, FiPhone, FiRepeat, FiShield, FiSlash, FiTrash2 } from 'react-icons/fi';
import { t } from '@/i18n/i18n';
import SaveError from '@/components/ui/SaveError/SaveError';
import { useSession } from '@/context/SessionProvider';

/** Numele rolurilor, așa cum le arătăm super adminului (rolul vine din server, cu litere mici). */
const ROLE_LABELS = {
  user: 'Utilizator',
  admin: 'Admin',
  super_admin: 'Super admin',
  given_super_admin: 'Super admin delegat',
};

/**
 * @param {string} role Rolul utilizatorului, ex. `admin` sau `super_admin`.
 * @returns {string} Numele rolului pe înțelesul oricui; un rol nou, necunoscut, apare așa cum vine.
 */
const roleLabel = (role) => t(ROLE_LABELS[role] || String(role || '').toUpperCase());

/**
 * @param {object} props
 * @param {object} props.user Utilizatorul.
 * @param {string} props.accentClass
 * @param {string} props.tagClass
 * @param {string} props.tagLabel Eticheta (ex. „Admin”).
 * @param {object} props.admin Starea panoului (vezi `AdminPanel.jsx`).
 * @returns {import('react').JSX.Element}
 */
export default function UserCard({ user: u, accentClass, tagClass, tagLabel, admin }) {
  const { busyUserId, handleToggleUserApproved, handleToggleUserRole, setMovingUser, setDeleteError, setDeletingUser } =
    admin;
  const isBusy = busyUserId === u.id;
  // Mesajul „Nu s-a salvat” apare doar pe cardul utilizatorului la care a eșuat acțiunea.
  const actionError = admin.userActionError?.id === u.id ? admin.userActionError.message : null;
  const isApproved = u.approved !== false;
  const isAdminRole = u.role === 'admin';
  const { isSuperAdmin } = useSession();

  return (
    <article key={u.id} className={`adm__kcard ${accentClass}`}>
      <div className="adm__kcard-top">
        <div>
          <h3 className="adm__kcard-title">{u.name || t('Utilizator fără nume')}</h3>
          <div className="adm__kcard-tags">
            <span className={`adm__kcard-tag ${tagClass}`}>{tagLabel}</span>
            {/* Rolul exact din baza de date îl vede doar super adminul (ex. „Super admin”, „Admin”, „Utilizator”). */}
            {isSuperAdmin && <span className="adm__kcard-role">{roleLabel(u.role)}</span>}
          </div>
        </div>
      </div>

      <div className="adm__kcard-meta">
        {u.email && (
          <span className="adm__kcard-meta-item">
            <FiMail size={13} aria-hidden="true" />
            {u.email}
          </span>
        )}
        {u.room && (
          <span className="adm__kcard-meta-item">
            <FiHome size={13} aria-hidden="true" />
            {t('Cam. {room}', { room: u.room })}
          </span>
        )}
        {u.phone && (
          <span className="adm__kcard-meta-item">
            <FiPhone size={13} aria-hidden="true" />
            {u.phone}
          </span>
        )}
      </div>

      {/* Bara de acțiuni, în 3 zone, ca adminul să le găsească mereu în același loc
          (așezarea pe rânduri e în `AdminPanel.scss`, la `adm__uactions`):
          1. acțiunea principală (activare / dezactivare), cu text, sus;
          2. acțiunile secundare (rol, mutare), lipite într-un singur grup cu chenar, dedesubt;
          3. ștergerea, singură în colțul din dreapta și doar cu iconiță, departe de restul,
             ca să nu fie apăsată din greșeală. Butoanele doar cu iconiță au `aria-label` (pentru cititoarele
             de ecran) și `title` (textul care apare când ții mouse-ul pe ele). */}
      <div className="adm__uactions">
        <button
          type="button"
          disabled={isBusy}
          onClick={() => handleToggleUserApproved(u)}
          className={`adm__uaction adm__uaction--primary ${isApproved ? 'adm__uaction--warn' : 'adm__uaction--mint'}`}
          data-tutorial={!isApproved ? 'admin-user-activate-action' : undefined}
        >
          {isApproved ? <FiSlash size={14} aria-hidden="true" /> : <FiCheck size={14} aria-hidden="true" />}
          {isApproved ? t('Dezactivează') : t('Activează')}
        </button>

        <div className="adm__uaction-group" role="group" aria-label={t('Alte acțiuni')}>
          {isApproved && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleToggleUserRole(u)}
              className="adm__uaction"
              data-tutorial={!isAdminRole ? 'admin-user-role-action' : undefined}
            >
              <FiShield size={13} aria-hidden="true" />
              {isAdminRole ? t('Scoate din admini') : t('Fă admin')}
            </button>
          )}
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setMovingUser(u)}
            className="adm__uaction right"
            data-tutorial="admin-user-move-action"
          >
            <FiRepeat size={13} aria-hidden="true" />
            {t('Mută')}
          </button>
        </div>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => {
            setDeleteError(null);
            setDeletingUser(u);
          }}
          className="adm__uaction adm__uaction--icon adm__uaction--danger"
          aria-label={t('Șterge')}
          title={t('Șterge')}
        >
          <FiTrash2 size={15} aria-hidden="true" />
        </button>
      </div>

      <SaveError message={actionError} />
    </article>
  );
}
