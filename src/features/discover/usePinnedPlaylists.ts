import { useMemo } from 'react';
import { resolvePinned } from './pins';
import type { DiscoverPlaylist } from './publicPlaylists';
import { usePins, type PinsState } from './usePins';
import { usePublicPlaylists } from './usePublicPlaylists';
import { usePublicSongs } from './usePublicSongs';

/** Pinned playlists with their songs, for the sidebar and Library. */
export function usePinnedPlaylists(): PinsState & { pinned: DiscoverPlaylist[] } {
  const pins = usePins();
  const { playlists } = usePublicPlaylists();
  const { songs } = usePublicSongs();
  const pinned = useMemo(
    () => resolvePinned(pins.pinnedIds, playlists, songs),
    [pins.pinnedIds, playlists, songs],
  );
  return { ...pins, pinned };
}
