/**
 * @fileoverview Secțiunea „Utilizatori”: lista studenților căminului, căutarea și acțiunile pe conturi.
 *
 * Lista se cere la deschidere și din nou la fiecare mesaj live pe topicul `admin` (cont nou, aprobare...).
 */
import { useState, useEffect, useMemo } from 'react';
import { userMessage } from '@rares/api/errors';
import { usersApi } from '@rares/api/usersApi';
import { onLive } from '@rares/live/socket';
import { EMAIL_RE } from '@rares/models/profileModel';
import { toast_error, toast_success } from '@rares/utils/Toasts';
import { logError } from '@rares/utils/logger';
import { t } from '@rares/i18n/i18n';

/**
 * @param {object} deps
 * @returns {object} Starea și acțiunile, citite de secțiunile panoului din obiectul `admin`.
 */
export function useAdminUsers({ isAdmin, activeCamin }) {
  const [users, setUsers] = useState([]);
  /** Adevărat până sosește prima listă: secțiunea arată atunci carduri gri, nu „niciun utilizator”. */
  const [usersLoading, setUsersLoading] = useState(true);
  const [userSearch, setUserSearch] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [busyUserId, setBusyUserId] = useState(null);
  /**
   * Ultima acțiune eșuată pe un utilizator (activare sau rol): `{ id, message }`, sau `null`.
   * Cardul acelui utilizator afișează mesajul „Nu s-a salvat”, pe lângă toast.
   */
  const [userActionError, setUserActionError] = useState(null);
  const [movingUser, setMovingUser] = useState(null);
  const [deletingUser, setDeletingUser] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  useEffect(() => {
    if (!isAdmin) return undefined;

    const loadUsers = () => {
      usersApi
        .getAll(activeCamin)
        .then((list) => setUsers(list.sort((a, b) => a.name.localeCompare(b.name, 'ro', { numeric: true }))))
        .catch((err) => toast_error(userMessage(err)))
        .finally(() => setUsersLoading(false));
    };
    loadUsers();
    const unsubUsers = onLive('admin', loadUsers);

    return unsubUsers;
  }, [isAdmin, activeCamin]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      const name = (u.name || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const room = (u.room || '').toLowerCase();
      const phone = (u.phone || '').toLowerCase();
      const role = (u.role || '').toLowerCase();
      return name.includes(q) || email.includes(q) || room.includes(q) || phone.includes(q) || role.includes(q);
    });
  }, [users, userSearch]);

  const handleToggleUserApproved = async (targetUser) => {
    if (busyUserId) return;
    const nextApproved = !targetUser.approved;
    setBusyUserId(targetUser.id);
    setUserActionError(null);
    try {
      await usersApi.setApproved(targetUser.email, nextApproved);
      toast_success(
        `Utilizatorul ${targetUser.name || targetUser.email || targetUser.id} a fost ${
          nextApproved ? 'activat' : 'dezactivat'
        }.`,
      );
    } catch (err) {
      logError('admin:user-approved', err);
      const message = userMessage(err);
      toast_error(message);
      setUserActionError({ id: targetUser.id, message });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleToggleUserRole = async (targetUser) => {
    if (busyUserId) return;
    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';
    setBusyUserId(targetUser.id);
    setUserActionError(null);
    try {
      await usersApi.setRole(targetUser.email, nextRole);
      toast_success(
        t('Rolul utilizatorului {name} a fost schimbat în {role}.', {
          name: targetUser.name || targetUser.email || targetUser.id,
          role: nextRole,
        }),
      );
    } catch (err) {
      logError('admin:user-role', err);
      const message = userMessage(err);
      toast_error(message);
      setUserActionError({ id: targetUser.id, message });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDeleteUser = async () => {
    const target = deletingUser;
    if (!target || busyUserId) return;
    setBusyUserId(target.id);
    setDeleteError(null);
    try {
      await usersApi.remove(target.id);
      setDeletingUser(null);
      toast_success(t('Utilizatorul {name} a fost șters.', { name: target.name || target.email }));
    } catch (err) {
      logError('admin:user-delete', err);
      setDeleteError(userMessage(err));
    } finally {
      setBusyUserId(null);
    }
  };

  const cleanUserEmail = userEmail.trim().toLowerCase();
  const userEmailValid = EMAIL_RE.test(cleanUserEmail);

  const handleUserByEmail = (action) => {
    if (!userEmailValid) {
      toast_error(t('Introdu un email valid.'));
      return;
    }
    const target = { id: cleanUserEmail, email: cleanUserEmail };
    if (action === 'approve') handleToggleUserApproved({ ...target, approved: false });
    else if (action === 'disable') handleToggleUserApproved({ ...target, approved: true });
    else if (action === 'admin') handleToggleUserRole({ ...target, role: 'user' });
    else handleToggleUserRole({ ...target, role: 'admin' });
  };

  const pendingUsersList = filteredUsers.filter((u) => u.approved === false);
  const standardUsersList = filteredUsers.filter((u) => u.approved !== false && u.role !== 'admin');
  const adminUsersList = filteredUsers.filter((u) => u.approved !== false && u.role === 'admin');

  return {
    adminUsersList,
    busyUserId,
    cleanUserEmail,
    deleteError,
    deletingUser,
    filteredUsers,
    handleDeleteUser,
    handleToggleUserApproved,
    handleToggleUserRole,
    handleUserByEmail,
    movingUser,
    pendingUsersList,
    setBusyUserId,
    setDeleteError,
    setDeletingUser,
    setMovingUser,
    setUserEmail,
    setUserSearch,
    setUsers,
    standardUsersList,
    userEmail,
    userEmailValid,
    userActionError,
    userSearch,
    users,
    usersLoading,
  };
}
