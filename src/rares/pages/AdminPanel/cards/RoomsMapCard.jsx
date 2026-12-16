/**
 * @fileoverview „Harta camerelor”: ultimul card din Setări → Camere. Arată fiecare cameră a căminului
 * (aceeași listă ca „Camerele căminului”) și, în ea, studenții care locuiesc acolo. Un click pe un student
 * deschide fereastra cu cardul lui complet (date de contact și butoanele de activare, rol, mutare, ștergere).
 *
 * DE UNDE VIN DATELE
 * - Camerele: `useRoomOptions(camin)`, aceeași listă (intervale + camere speciale) pe care o vede studentul
 *   la înregistrare. Dacă serverul nu o poate trimite, folosim măcar camerele în care stă cineva.
 * - Studenții: `admin.users`, lista încărcată deja de panoul de admin (nu facem o cerere nouă). Când un
 *   admin activează, mută sau șterge pe cineva, lista se actualizează, iar harta odată cu ea.
 *
 * DE CE „CHEIE” PENTRU CAMERĂ
 * Același număr poate fi scris diferit: „012”, „12 ”, „mansardă” / „Mansardă”. `roomKey` le aduce la aceeași
 * formă, ca un student să fie pus în camera corectă indiferent cum a fost salvată camera lui.
 */
import { useMemo, useState } from 'react';
import { FiShield } from 'react-icons/fi';
import { useSession } from '@rares/context/SessionProvider';
import { useRoomOptions } from '@rares/hooks/useRoomOptions';
import { usersApi } from '@rares/api/usersApi';
import { userMessage } from '@rares/api/errors';
import { toast_error, toast_success } from '@rares/utils/Toasts';
import ConfirmDialog from '@rares/components/ui/ConfirmDialog/ConfirmDialog';
import { Skeleton } from '@rares/components/ui/Skeleton/Skeleton';
import UserDetailsDialog from '../dialogs/UserDetailsDialog';
import { t } from '@rares/i18n/i18n';
import './RoomsMapCard.scss';

/**
 * Forma comună a unei camere, folosită doar la comparare.
 *
 * @param {string} room Camera, cum e scrisă (ex. „012”, „ Mansardă ”).
 * @returns {string} „12”, „mansardă”.
 */
const roomKey = (room) => {
  const clean = String(room ?? '')
    .trim()
    .replace(/\s+/g, ' ');
  return /^\d{1,3}$/.test(clean) ? String(Number(clean)) : clean.toLocaleLowerCase('ro');
};

/**
 * Numele scurt de pe „eticheta” unui student: prenumele (ultimul cuvânt din nume), ca să încapă în cameră.
 *
 * @param {{ name?: string, email?: string }} user
 * @returns {string}
 */
const shortName = (user) => {
  const parts = String(user.name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return user.email || t('Fără nume');
  return parts.length === 1 ? parts[0] : parts[parts.length - 1];
};

/**
 * Inițialele din cercul de pe etichetă (ex. „Popescu Ana” → „PA”).
 *
 * @param {{ name?: string, email?: string }} user
 * @returns {string}
 */
const initials = (user) => {
  const parts = String(user.name || user.email || '?')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toLocaleUpperCase('ro');
};

/**
 * Starea unui student, care alege culoarea etichetei: admin, neaprobat sau activ.
 *
 * @param {{ role?: string, approved?: boolean }} user
 * @returns {'admin' | 'pending' | 'active'}
 */
const userTone = (user) => {
  if (user.role === 'admin') return 'admin';
  return user.approved === false ? 'pending' : 'active';
};

/**
 * @param {object} props
 * @param {object} props.admin Starea panoului (vezi `AdminPanel.jsx`): folosim `users`, `usersLoading`.
 * @returns {import('react').JSX.Element}
 */
export default function RoomsMapCard({ admin }) {
  const { users, usersLoading, setUsers } = admin;
  const { activeCamin, user: currentUser } = useSession();
  const rooms = useRoomOptions(activeCamin);
  /** Doar camerele în care stă cineva (filtru), ca harta să fie scurtă într-un cămin mare. */
  const [onlyOccupied, setOnlyOccupied] = useState(false);
  /** Id-ul studentului deschis în fereastră. Ținem id-ul, nu obiectul, ca fereastra să arate mereu datele la zi. */
  const [openUserId, setOpenUserId] = useState(null);
  const [confirmUnapproveOpen, setConfirmUnapproveOpen] = useState(false);
  const [unapproving, setUnapproving] = useState(false);

  const canUnapproveAll = ['ADMIN', 'GIVEN_SUPER_ADMIN', 'SUPER_ADMIN'].includes(currentUser?.role);
  const unapproveTargetsCount = useMemo(
    () => users.filter((u) => u.approved && (u.role === 'user' || u.role === 'given_super_admin')).length,
    [users],
  );

  const handleUnapproveAll = async () => {
    setUnapproving(true);
    try {
      await usersApi.unapproveAll(activeCamin);
      if (setUsers) {
        setUsers((prev) =>
          prev.map((u) => (u.role === 'user' || u.role === 'given_super_admin' ? { ...u, approved: false } : u)),
        );
      }
      toast_success(t('Toți utilizatorii eligibili au fost trecuți în stare neaprobată.'));
      setConfirmUnapproveOpen(false);
    } catch (err) {
      toast_error(userMessage(err));
    }
    setUnapproving(false);
  };

  // Grupăm studenții pe camere o singură dată pe listă (`useMemo`), nu la fiecare randare.
  const { list, others, occupiedCount } = useMemo(() => {
    const byRoom = new Map();
    for (const user of users) {
      const key = roomKey(user.room);
      if (!byRoom.has(key)) byRoom.set(key, []);
      byRoom.get(key).push(user);
    }
    byRoom.forEach((people) => people.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ro')));

    // Camerele căminului, în ordinea din listă. Fără listă de la server: camerele în care stă cineva.
    const names =
      rooms.options ??
      [...new Set(users.map((u) => u.room.trim()).filter(Boolean))].sort((a, b) =>
        a.localeCompare(b, 'ro', { numeric: true }),
      );
    const known = new Set(names.map(roomKey));
    const all = names.map((room) => ({ room, people: byRoom.get(roomKey(room)) ?? [] }));

    // Studenții a căror cameră nu (mai) e în lista căminului, ex. după ce un interval a fost scos.
    const outside = users.filter((u) => !known.has(roomKey(u.room)));
    return { list: all, others: outside, occupiedCount: all.filter((r) => r.people.length > 0).length };
  }, [users, rooms.options]);

  const visible = onlyOccupied ? list.filter((r) => r.people.length > 0) : list;
  const openUser = users.find((u) => u.id === openUserId) ?? null;
  const loading = usersLoading || rooms.loading;

  /** O etichetă de student: buton (se poate apăsa și din tastatură), colorat după stare. */
  const renderPerson = (user) => (
    <li key={user.id}>
      <button
        type="button"
        className={`rooms-map__person rooms-map__person--${userTone(user)}`}
        onClick={() => setOpenUserId(user.id)}
        title={`${user.name || user.email}${user.approved === false ? ` · ${t('neaprobat')}` : ''}`}
      >
        <span className="rooms-map__avatar" aria-hidden="true">
          {initials(user)}
        </span>
        <span className="rooms-map__person-name">{shortName(user)}</span>
        {user.role === 'admin' && <FiShield size={12} aria-label={t('Administrator')} />}
      </button>
    </li>
  );

  return (
    <section className="adm__panel-card rooms-map">
      <div className="rooms-map__head">
        <div>
          <h3 className="adm__card-heading">{t('Harta camerelor')}</h3>
          <p className="adm__card-sub">
            {t('Cine stă în fiecare cameră. Apasă pe un student ca să-i vezi datele și să-l administrezi.')}
          </p>
        </div>
        {!loading && (
          <span className="rooms-map__count">
            {t('{occupied} din {total} camere ocupate · {people} studenți', {
              occupied: occupiedCount,
              total: list.length,
              people: users.length,
            })}
          </span>
        )}
      </div>

      <div className="rooms-map__toolbar">
        {/* Legenda culorilor: aceleași culori ca în coloanele din „Utilizatori”. */}
        <ul className="rooms-map__legend" aria-label={t('Legenda culorilor')}>
          <li>
            <span className="rooms-map__dot rooms-map__dot--active" /> {t('Activ')}
          </li>
          <li>
            <span className="rooms-map__dot rooms-map__dot--pending" /> {t('Neaprobat')}
          </li>
          <li>
            <span className="rooms-map__dot rooms-map__dot--admin" /> {t('Administrator')}
          </li>
        </ul>
        <div className="rooms-map__toolbar-actions">
          <label className="rooms-map__filter">
            <input type="checkbox" checked={onlyOccupied} onChange={(e) => setOnlyOccupied(e.target.checked)} />
            {t('Doar camerele ocupate')}
          </label>
          {canUnapproveAll && (
            <button
              type="button"
              className="rooms-map__unapprove-btn"
              disabled={loading || unapproveTargetsCount === 0 || unapproving}
              onClick={() => setConfirmUnapproveOpen(true)}
            >
              {t('Dezactivează toți locatarii ({count})', { count: unapproveTargetsCount })}
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="rooms-map__grid" aria-busy="true">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="rooms-map__room rooms-map__room--skeleton" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <p className="rooms-map__empty">
          {onlyOccupied ? t('Nicio cameră ocupată.') : t('Căminul nu are încă nicio cameră.')}
        </p>
      ) : (
        <ul className="rooms-map__grid" aria-label={t('Camerele și studenții din ele')}>
          {visible.map(({ room, people }) => (
            <li key={room} className={`rooms-map__room ${people.length === 0 ? 'rooms-map__room--empty' : ''}`}>
              <div className="rooms-map__room-head">
                <span className="rooms-map__room-name">{room}</span>
                <span className="rooms-map__room-count">{people.length === 0 ? t('liberă') : people.length}</span>
              </div>
              {people.length > 0 && <ul className="rooms-map__people">{people.map(renderPerson)}</ul>}
            </li>
          ))}
        </ul>
      )}

      {!loading && others.length > 0 && (
        <div className="rooms-map__others">
          <p className="rooms-map__others-title">
            {t('Studenți în camere care nu mai sunt în lista căminului ({count})', { count: others.length })}
          </p>
          <ul className="rooms-map__people rooms-map__people--row">{others.map(renderPerson)}</ul>
        </div>
      )}

      {openUser && <UserDetailsDialog user={openUser} admin={admin} onClose={() => setOpenUserId(null)} />}

      {confirmUnapproveOpen && (
        <ConfirmDialog
          title={t('Dezactivezi toți locatarii?')}
          text={t(
            'Toți utilizatorii cu rol de USER și GIVEN_SUPER_ADMIN din acest cămin ({count}) vor deveni neaprobați și nu vor mai putea face rezervări până nu sunt aprobați din nou.',
            { count: unapproveTargetsCount },
          )}
          confirmLabel={t('Da, dezactivează pe toți')}
          danger
          busy={unapproving}
          onConfirm={handleUnapproveAll}
          onClose={() => setConfirmUnapproveOpen(false)}
        />
      )}
    </section>
  );
}
