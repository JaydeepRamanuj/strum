import { useEffect, useMemo } from 'react';
import { useAuth } from '@/features/auth/useAuth';
import { ownerNameFor } from '@/features/discover/publicSongs';
import type { SongOwner } from '@/types/song';
import { syncServerClock } from './serverClock';

/** The signed-in user as rooms show them. Also gets the clock ready, so joining needn't wait. */
export function useMe(): SongOwner | null {
  const { user } = useAuth();
  const me = useMemo(() => (user ? { uid: user.uid, name: ownerNameFor(user) } : null), [user]);
  const uid = me?.uid ?? null;
  useEffect(() => {
    if (uid) void syncServerClock(uid);
  }, [uid]);
  return me;
}
