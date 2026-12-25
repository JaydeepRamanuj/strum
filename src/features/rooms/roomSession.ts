import { create } from 'zustand';
import { toast } from '@/components/toastStore';
import type { QueueSnapshot } from '@/features/player/playerPersistence';
import { usePlayerStore } from '@/features/player/playerStore';
import type { Room } from '@/types/room';
import type { SongOwner } from '@/types/song';
import { markListening, stopListening, subscribeRoom } from './roomApi';
import { toPlayerSong } from './roomSongs';
import { roomPosition } from './roomTimeline';
import { serverNow } from './serverClock';

/** How often the player is compared with the room. */
export const FOLLOW_MS = 5_000;
export const HEARTBEAT_MS = 90_000;
/** Being this far from the room is corrected by seeking. */
const MAX_DRIFT_SEC = 2.5;
/** When the user presses play again, get closer than that. */
const MAX_DRIFT_ON_PLAY_SEC = 1;
/** Leaves time to buffer after a correction, so a slow connection doesn't seek over and over. */
const BETWEEN_SEEKS_MS = 10_000;
/** A song this close to its end is left to finish rather than cut or moved. */
const FINISH_SEC = 8;
/** The very last song gets longer, so nobody is cut off when the room closes. */
const FINISH_LAST_SEC = 30;

export interface RoomEnded {
  name: string;
  ownerUid: string;
  /** `stopped`: the creator closed it. `ranOut`: no more songs. `deleted`: the room is gone. */
  reason: 'stopped' | 'ranOut' | 'deleted';
}

interface RoomSessionState {
  /** The room the user is listening in. */
  roomId: string | null;
  room: Room | null;
  /** The room that has just closed, until the user has seen the message. */
  ended: RoomEnded | null;
  dismissEnded: () => void;
}

export const useRoomSession = create<RoomSessionState>((set) => ({
  roomId: null,
  room: null,
  ended: null,
  dismissEnded: () => set({ ended: null }),
}));

const get = () => useRoomSession.getState();
const player = () => usePlayerStore.getState();

let me: SongOwner | null = null;
/** The user's own queue, put back afterwards. */
let own: QueueSnapshot | null = null;
let unsubscribe: (() => void) | null = null;
let followTimer: ReturnType<typeof setInterval> | null = null;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
let lastSeekAt = 0;
/** The start time being saved: older versions of the room still arrive until it has been. */
let startingAtMs: number | null = null;
/** True while this file changes the player, so its own changes aren't taken for the user's. */
let steering = false;

function steer(action: () => void): void {
  steering = true;
  try {
    action();
  } finally {
    steering = false;
  }
}

/** Forgets the room without touching the player. */
function detach(): void {
  const { roomId } = get();
  unsubscribe?.();
  unsubscribe = null;
  if (followTimer !== null) clearInterval(followTimer);
  if (heartbeatTimer !== null) clearInterval(heartbeatTimer);
  followTimer = null;
  heartbeatTimer = null;
  if (roomId && me) stopListening(roomId, me.uid).catch(() => undefined);
  me = null;
  startingAtMs = null;
  useRoomSession.setState({ roomId: null, room: null });
}

function giveBackOwnQueue(): void {
  const queue = own;
  own = null;
  steer(() => player().exitRoom(queue));
}

/** Leaves the room and puts the user's own queue back, paused. */
export function leaveRoom(): void {
  if (get().roomId === null) return;
  detach();
  giveBackOwnQueue();
}

function finish(reason: RoomEnded['reason']): void {
  const { room } = get();
  detach();
  giveBackOwnQueue();
  if (room) {
    useRoomSession.setState({ ended: { name: room.name, ownerUid: room.ownerUid, reason } });
  }
}

/** Loads the song the room is on, at the point it is at. */
function playFromRoom(room: Room, index: number, positionSec: number): void {
  lastSeekAt = Date.now();
  steer(() => player().enterRoom(room, room.songs.slice(index).map(toPlayerSong), positionSec));
}

function matchUpcoming(room: Room, currentIndex: number): void {
  const p = player();
  const upcoming = room.songs.slice(currentIndex + 1);
  const shown = p.queue.slice(p.index + 1);
  const same = upcoming.length === shown.length && upcoming.every((s, i) => s.id === shown[i].id);
  if (!same) steer(() => player().setRoomUpcoming(upcoming.map(toPlayerSong)));
}

/** Brings the player in line with the room. `resumed`: the user has just pressed play again. */
function follow(resumed = false): void {
  const { room } = get();
  if (!room) return;
  const p = player();
  const current = p.queue[p.index];
  const at = roomPosition(room, serverNow());
  // The player got through its queue. (A paused player stops short of the end.)
  const playedOut = !p.isPlaying && p.durationSec > 0 && p.positionSec >= p.durationSec;

  if (!at) {
    // The room is over. Whoever is a little behind hears the last song to its end.
    const last = room.songs.at(-1);
    const left = p.durationSec - p.positionSec;
    if (p.isPlaying && last && current?.id === last.id && left > 0 && left < FINISH_LAST_SEC)
      return;
    finish(room.closing || room.startedAtMs === null ? 'stopped' : 'ranOut');
    return;
  }

  // Paused by the user: leave it alone. Pressing play catches up.
  if (!p.isPlaying && !playedOut) return;

  const mine = room.songs.findIndex((s) => s.id === current?.id);
  if (mine > at.index) {
    // Slightly ahead (or past a song that wouldn't play): the room will catch up.
    matchUpcoming(room, mine);
    return;
  }
  if (mine !== at.index) {
    const justEnding = mine === at.index - 1 && mine >= 0 && at.positionSec < FINISH_SEC;
    if (justEnding && p.isPlaying && !resumed) {
      matchUpcoming(room, mine);
      return;
    }
    playFromRoom(room, at.index, at.positionSec);
    return;
  }

  matchUpcoming(room, mine);
  if (playedOut) return;
  const drift = Math.abs(at.positionSec - p.positionSec);
  if (resumed) {
    if (drift > MAX_DRIFT_ON_PLAY_SEC) steer(() => player().seekInRoom(at.positionSec));
    return;
  }
  const nearEnd = p.durationSec - at.positionSec < FINISH_SEC;
  if (drift <= MAX_DRIFT_SEC || p.isBuffering || nearEnd) return;
  if (Date.now() - lastSeekAt < BETWEEN_SEEKS_MS) return;
  lastSeekAt = Date.now();
  steer(() => player().seekInRoom(at.positionSec));
}

/**
 * Starts listening in a live room. Call it straight from a click: browsers only start sound for
 * one. Returns false when the room isn't live.
 *
 * `starting`: the creator has just started this room and that is still being saved. The database
 * first reports the room as it was before, which must not be taken for the room being closed.
 */
export function joinRoom(room: Room, listener: SongOwner, { starting = false } = {}): boolean {
  const at = roomPosition(room, serverNow());
  if (!at) return false;
  if (get().roomId === room.id) return true;

  if (get().roomId !== null) {
    // Straight from one room to another: `own` already holds the user's own queue.
    detach();
  } else {
    const p = player();
    own =
      p.queue.length > 0
        ? { songs: p.queue, index: p.index, positionSec: p.positionSec, source: p.source }
        : null;
  }

  me = listener;
  startingAtMs = starting ? room.startedAtMs : null;
  useRoomSession.setState({ roomId: room.id, room, ended: null });
  playFromRoom(room, at.index, at.positionSec);

  unsubscribe = subscribeRoom(
    room.id,
    (next) => {
      if (get().roomId !== room.id) return;
      if (!next) {
        finish('deleted');
        return;
      }
      if (startingAtMs !== null) {
        if (next.startedAtMs === null || next.startedAtMs < startingAtMs) return;
        startingAtMs = null;
      }
      useRoomSession.setState({ room: next });
      follow();
    },
    // No connection: carry on with the queue as it was last seen.
    () => undefined,
  );
  followTimer = setInterval(() => follow(), FOLLOW_MS);
  const beat = () => void markListening(room.id, listener).catch(() => undefined);
  beat();
  heartbeatTimer = setInterval(beat, HEARTBEAT_MS);
  return true;
}

usePlayerStore.subscribe((s, prev) => {
  const { roomId, room } = get();
  if (steering || roomId === null) return;
  if (s.roomId !== roomId) {
    // The user played something of their own.
    const name = room?.name;
    own = null;
    detach();
    toast.info(`You left “${name}”`);
    return;
  }
  if (s.isPlaying && !prev.isPlaying) follow(true);
  // The last song ended: don't wait for the next check to say the room is closed.
  else if (!s.isPlaying && prev.isPlaying && s.positionSec >= s.durationSec) follow();
});

document.addEventListener('visibilitychange', () => {
  // Timers are slowed down in the background, so catch up when the app is opened again.
  if (document.visibilityState === 'visible') follow();
});
