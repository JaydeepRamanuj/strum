import type { Song } from '@/types/song';
import type { DiscoverPlaylist, PublicPlaylist } from './publicPlaylists';

/**
 * Pinned playlists that can be opened, in the order they were pinned. One that is no longer shared,
 * or has no playable songs left, is skipped; its pin is kept in case it is shared again.
 */
export function resolvePinned(
  ids: string[],
  playlists: PublicPlaylist[],
  publicSongs: Song[],
): DiscoverPlaylist[] {
  const playlistById = new Map(playlists.map((p) => [p.id, p]));
  const songById = new Map(publicSongs.map((s) => [s.id, s]));
  return ids.flatMap((id) => {
    const playlist = playlistById.get(id);
    if (!playlist) return [];
    const songs = playlist.songIds.flatMap((songId) => songById.get(songId) ?? []);
    return songs.length > 0 ? [{ playlist, songs }] : [];
  });
}
