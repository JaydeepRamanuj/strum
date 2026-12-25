import type { RoomListener, RoomRequest, RoomSong } from '@/types/room';
import type { Song, SongOwner } from '@/types/song';

/** A listener is shown as gone after this long without a sign of life (`HEARTBEAT_MS` is 90 s). */
export const LISTENER_GONE_MS = 200_000;

/** Requests one person can have waiting. The rules allow the same three slots. */
export const MAX_REQUESTS = 3;

/** Copies what a room needs from a public song. `me` is the owner of the user's own songs. */
export function toRoomSong(song: Song, me: SongOwner, requestedBy: SongOwner | null): RoomSong {
  return {
    id: song.id,
    title: song.title,
    artist: song.artist,
    album: song.album,
    durationSec: song.durationSec,
    cloudinaryPublicId: song.cloudinaryPublicId,
    format: song.format,
    coverPublicId: song.coverPublicId,
    coverUrl: song.coverUrl,
    owner: song.owner ?? me,
    requestedBy,
  };
}

/** The other way round, for the player. */
export function toPlayerSong(song: RoomSong): Song {
  return {
    id: song.id,
    title: song.title,
    artist: song.artist,
    album: song.album,
    durationSec: song.durationSec,
    cloudinaryPublicId: song.cloudinaryPublicId,
    format: song.format,
    coverPublicId: song.coverPublicId,
    coverUrl: song.coverUrl,
    owner: song.owner,
    audioUrl: '',
    bytes: 0,
    searchKeywords: [],
    deleted: false,
    isPublic: true,
    dupKey: null,
    createdAt: null,
  };
}

/** Request ids the user can still use, e.g. `u1_0`. Empty when three are waiting. */
export function freeRequestSlots(uid: string, requests: RoomRequest[]): string[] {
  const used = new Set(requests.map((r) => r.id));
  return Array.from({ length: MAX_REQUESTS }, (_, i) => `${uid}_${i}`).filter(
    (id) => !used.has(id),
  );
}

export function activeListeners(listeners: RoomListener[], nowMs: number): RoomListener[] {
  return listeners
    .filter((l) => nowMs - l.seenAtMs < LISTENER_GONE_MS)
    .sort((a, b) => a.name.localeCompare(b.name));
}
