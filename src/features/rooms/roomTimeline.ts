import { moveItem } from '@/features/player/queueLogic';
import { ValidationError } from '@/lib/errors';
import type { RoomSession, RoomSong } from '@/types/room';

/** Matches `firestore.rules`. */
export const MAX_ROOM_SONGS = 100;

const EMPTY: RoomSession = { songs: [], startedAtMs: null, closing: false };

/** A song without a known length would never move on; give it a second. */
const lengthMs = (song: RoomSong) => Math.max(1, song.durationSec) * 1000;

export interface RoomPosition {
  /** Index in `session.songs`. */
  index: number;
  positionSec: number;
}

/**
 * Which song the room is on and how far in, worked out from when the queue started. Null when the
 * room isn't started or its queue has run out. `nowMs` is server time (see `serverNow`).
 */
export function roomPosition(session: RoomSession, nowMs: number): RoomPosition | null {
  if (session.startedAtMs === null) return null;
  let left = Math.max(0, nowMs - session.startedAtMs);
  for (let index = 0; index < session.songs.length; index++) {
    const length = lengthMs(session.songs[index]);
    if (left < length) return { index, positionSec: left / 1000 };
    left -= length;
  }
  return null;
}

export const isLive = (session: RoomSession, nowMs: number): boolean =>
  roomPosition(session, nowMs) !== null;

/**
 * The session as it is now: played songs dropped, the current song first and still at the same
 * point. A queue that ran out gives an empty room that hasn't started.
 */
export function currentSession(session: RoomSession, nowMs: number): RoomSession {
  if (session.startedAtMs === null) return session;
  const at = roomPosition(session, nowMs);
  if (!at) return EMPTY;
  const played = session.songs.slice(0, at.index);
  return {
    ...session,
    songs: session.songs.slice(at.index),
    startedAtMs: played.reduce((ms, song) => ms + lengthMs(song), session.startedAtMs),
  };
}

export function startSession(session: RoomSession, nowMs: number): RoomSession {
  const { songs } = currentSession(session, nowMs);
  if (songs.length === 0) throw new ValidationError('Add some songs first.');
  return { songs, startedAtMs: nowMs, closing: false };
}

/** Moves on to the next song. Skipping the last one closes the room. */
export function skipSong(session: RoomSession, nowMs: number): RoomSession {
  const songs = currentSession(session, nowMs).songs.slice(1);
  return songs.length === 0 ? EMPTY : { songs, startedAtMs: nowMs, closing: false };
}

/** Lets the current song play to its end, then the room is closed. */
export function stopSession(session: RoomSession, nowMs: number): RoomSession {
  const now = currentSession(session, nowMs);
  if (now.startedAtMs === null) return now;
  return { ...now, songs: now.songs.slice(0, 1), closing: true };
}

/**
 * Keeps a stopped room open while its last song is still playing. `dropped` are the songs that were
 * waiting when it was stopped; they go back in the queue.
 */
export function reopenSession(
  session: RoomSession,
  dropped: RoomSong[],
  nowMs: number,
): RoomSession {
  if (!isLive(session, nowMs)) {
    throw new ValidationError('The last song has ended. Add songs and start the room again.');
  }
  return addSongs({ ...session, closing: false }, dropped, nowMs);
}

/** Adds songs at the end. A song that is playing or already waiting isn't added again. */
export function addSongs(session: RoomSession, added: RoomSong[], nowMs: number): RoomSession {
  const now = currentSession(session, nowMs);
  const songs = [...now.songs];
  const ids = new Set(songs.map((s) => s.id));
  for (const song of added) {
    if (ids.has(song.id)) continue;
    ids.add(song.id);
    songs.push(song);
  }
  if (songs.length > MAX_ROOM_SONGS) {
    throw new ValidationError(`A room can have up to ${MAX_ROOM_SONGS} songs waiting.`);
  }
  return { ...now, songs };
}

/** Index of the first song that can still be moved or removed. */
const firstUpcoming = (session: RoomSession) => (session.startedAtMs === null ? 0 : 1);

/** Puts `songId` where `overId` is. Neither can be the song that is playing. */
export function moveUpcoming(
  session: RoomSession,
  songId: string,
  overId: string,
  nowMs: number,
): RoomSession {
  const now = currentSession(session, nowMs);
  const from = now.songs.findIndex((s) => s.id === songId);
  const to = now.songs.findIndex((s) => s.id === overId);
  const first = firstUpcoming(now);
  if (from < first || to < first) return now;
  return { ...now, songs: moveItem(now.songs, from, to) };
}

export function removeUpcoming(session: RoomSession, songId: string, nowMs: number): RoomSession {
  const now = currentSession(session, nowMs);
  const first = firstUpcoming(now);
  return { ...now, songs: now.songs.filter((s, i) => i < first || s.id !== songId) };
}
