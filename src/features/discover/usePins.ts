import { useCallback, useEffect, useState } from 'react';
import { toast } from '@/components/toastStore';
import { useAuth } from '@/features/auth/useAuth';
import { setPinned, subscribePinnedIds } from './pinApi';
import type { PublicPlaylist } from './publicPlaylists';

export interface PinsState {
  /** Pinned playlist ids, in the order they were pinned. */
  pinnedIds: string[];
  togglePin: (playlist: Pick<PublicPlaylist, 'id' | 'name'>) => void;
}

const NONE: string[] = [];

/** The signed-in user's pinned playlists. They follow the account across devices. */
export function usePins(): PinsState {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const [ids, setIds] = useState<string[]>(NONE);

  useEffect(() => {
    if (!uid) return;
    // If pins can't be read, the app simply shows none.
    return subscribePinnedIds(uid, setIds, () => undefined);
  }, [uid]);

  const togglePin = useCallback<PinsState['togglePin']>(
    ({ id, name }) => {
      if (!uid) return;
      const pin = !ids.includes(id);
      setPinned(uid, id, pin).then(
        () => toast.success(pin ? `Pinned “${name}” to your playlists` : `Unpinned “${name}”`),
        () => toast.error(`Couldn't ${pin ? 'pin' : 'unpin'} “${name}”. Try again.`),
      );
    },
    [uid, ids],
  );

  return { pinnedIds: ids, togglePin };
}
