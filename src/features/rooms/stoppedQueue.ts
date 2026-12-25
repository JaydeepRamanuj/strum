import type { RoomSession, RoomSong } from '@/types/room';

/**
 * The songs that were waiting when the user stopped their room, so restarting it can put them back.
 * Kept on this device only, until the app is reloaded.
 */
let stopped: { startedAtMs: number | null; songs: RoomSong[] } | null = null;

/** `closing` is the room as saved by the stop; `waiting` the songs that dropped out of it. */
export function rememberStopped(closing: RoomSession, waiting: RoomSong[]): void {
  stopped = { startedAtMs: closing.startedAtMs, songs: waiting };
}

/** The songs dropped by that same stop; empty when it was done on another device or earlier. */
export const droppedByStop = (closing: RoomSession): RoomSong[] =>
  stopped?.startedAtMs === closing.startedAtMs ? stopped.songs : [];
