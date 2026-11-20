import { useEffect } from 'react';
import { connectLive, disconnectLive } from '@/core/live/socket';
import { useSession } from '@/features/auth/SessionProvider';

export default function LiveSync() {
  const { user, activeCamin, isAdmin, isApproved, applyServerUser } = useSession();
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return undefined;
    connectLive({ camin: activeCamin, userId, isAdmin, approved: isApproved, onMe: applyServerUser });
    return disconnectLive;
  }, [userId, activeCamin, isAdmin, isApproved, applyServerUser]);

  return null;
}
