import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useToastStore } from '@/components/toastStore';
import type { Room, RoomSong } from '@/types/room';
import type { Song } from '@/types/song';

const { engine, api } = vi.hoisted(() => ({
  engine: {
    emit: null as ((e: Record<string, unknown>) => void) | null,
    load: vi.fn(),
    play: vi.fn(),
    pause: vi.fn(),
    seek: vi.fn(),
    setVolume: vi.fn(),
    setMuted: vi.fn(),
    setNext: vi.fn(),
    hasLocal: vi.fn(() => false),
    subscribe: (l: (e: Record<string, unknown>) => void) => {
      engine.emit = l;
      return () => undefined;
    },
  },
  api: {
    push: null as ((room: unknown) => void) | null,
    unsubscribe: vi.fn(),
    markListening: vi.fn(() => Promise.resolve()),
    stopListening: vi.fn(() => Promise.resolve()),
  },
}));

vi.mock('@/features/player/audioEngine', () => ({ audioEngine: engine, MEDIA_ERR_DECODE: 3 }));
vi.mock('@/features/offline/downloadsStore', () => ({
  isDownloaded: () => false,
  offlineAudioUrl: () => Promise.resolve(null),
}));
vi.mock('@/config/cloudinary', () => ({
  streamUrl: (id: string) => id,
  streamIsMp3: () => true,
}));
vi.mock('@/features/player/nextTrack', () => ({ warmStream: () => undefined }));
vi.mock('./clockApi', () => ({ writeClock: () => Promise.reject(new Error('offline')) }));
vi.mock('./roomApi', () => ({
  markListening: api.markListening,
  stopListening: api.stopListening,
  subscribeRoom: (_id: string, onNext: (room: unknown) => void) => {
    api.push = onNext;
    return api.unsubscribe;
  },
}));

import { LIBRARY_SOURCE, usePlayerStore } from '@/features/player/playerStore';
import { FOLLOW_MS, joinRoom, leaveRoom, useRoomSession } from './roomSession';

const T = 1_700_000_000_000;
const ME = { uid: 'u1', name: 'Asha' };
const song = (id: string, durationSec = 100): RoomSong => ({
  id,
  title: id,
  artist: 'x',
  album: null,
  durationSec,
  cloudinaryPublicId: id,
  format: 'mp3',
  coverPublicId: null,
  coverUrl: null,
  owner: { uid: 'u2', name: 'Rahul' },
  requestedBy: null,
});
const room = (over: Partial<Room> = {}): Room => ({
  id: 'u2',
  ownerUid: 'u2',
  ownerName: 'Rahul',
  name: 'Lo-fi',
  genre: '',
  description: null,
  activeTimes: '',
  songs: [song('a'), song('b'), song('c')],
  startedAtMs: T,
  closing: false,
  createdAt: null,
  ...over,
});
const mine = (id: string) => ({ ...song(id), owner: undefined }) as unknown as Song;

const player = () => usePlayerStore.getState();
const currentId = () => player().queue[player().index]?.id;
const upNext = () =>
  player()
    .queue.slice(player().index + 1)
    .map((s) => s.id);
const session = () => useRoomSession.getState();
const at = (sec: number) => vi.setSystemTime(T + sec * 1000);
/** The engine reports sound at this point of the song. */
const hear = (positionSec: number, durationSec = 100) => {
  engine.emit?.({ type: 'playing' });
  engine.emit?.({ type: 'time', positionSec, durationSec });
};
const tick = () => vi.advanceTimersByTime(FOLLOW_MS);

beforeEach(() => {
  vi.useFakeTimers({ now: T });
  leaveRoom();
  usePlayerStore.setState({
    queue: [],
    originalQueue: [],
    index: 0,
    isPlaying: false,
    source: null,
  });
  useRoomSession.setState({ ended: null });
  useToastStore.setState({ toasts: [] });
  vi.clearAllMocks();
});

describe('joining', () => {
  it('starts the current song where the room is, and says who is listening', () => {
    at(130);
    expect(joinRoom(room(), ME)).toBe(true);
    expect(engine.load).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'b' }), 30);
    expect(engine.play).toHaveBeenCalled();
    expect(upNext()).toEqual(['c']);
    expect(api.markListening).toHaveBeenCalledWith('u2', ME);
  });

  it("doesn't join a room that isn't live", () => {
    at(301);
    expect(joinRoom(room(), ME)).toBe(false);
    expect(joinRoom(room({ startedAtMs: null }), ME)).toBe(false);
    expect(session().roomId).toBeNull();
    expect(engine.load).not.toHaveBeenCalled();
  });
});

describe('following the room', () => {
  beforeEach(() => {
    joinRoom(room(), ME);
    hear(0);
    vi.clearAllMocks();
  });

  it('moves to the next song at once when the creator skips', () => {
    at(20);
    hear(20);
    api.push?.(room({ songs: [song('b'), song('c')], startedAtMs: T + 20_000 }));
    expect(engine.load).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'b' }), 0);
  });

  it('takes over queue changes without interrupting the song', () => {
    at(20);
    hear(20);
    api.push?.(room({ songs: [song('a'), song('c'), song('d')] }));
    expect(upNext()).toEqual(['c', 'd']);
    expect(engine.load).not.toHaveBeenCalled();
    expect(engine.seek).not.toHaveBeenCalled();
  });

  it('leaves a small difference alone and corrects a big one', () => {
    at(28);
    hear(31);
    tick(); // room at 33 s, player at 31 s
    expect(engine.seek).not.toHaveBeenCalled();
    at(45);
    hear(31);
    tick(); // room at 50 s
    expect(engine.seek).toHaveBeenLastCalledWith(50);
  });

  it('lets a listener who is slightly behind finish the song', () => {
    at(98);
    hear(95);
    tick(); // room is 3 s into "b"
    expect(currentId()).toBe('a');
    expect(engine.load).not.toHaveBeenCalled();
  });

  it('stays quiet while the listener has paused, and catches up on play', () => {
    at(20);
    hear(20);
    player().pause();
    at(140);
    tick();
    expect(engine.load).not.toHaveBeenCalled();
    player().play();
    expect(engine.load).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'b' }), 45);
  });
});

describe('when the room closes', () => {
  const closing = () => room({ songs: [song('a')], closing: true });

  beforeEach(() => {
    player().playList([mine('own1'), mine('own2')], 1, LIBRARY_SOURCE);
    engine.emit?.({ type: 'time', positionSec: 12, durationSec: 100 });
    joinRoom(room(), ME);
    hear(0);
    vi.clearAllMocks();
  });

  it('plays the current song to its end after the creator stops, then says it is closed', () => {
    at(50);
    hear(50);
    api.push?.(closing());
    expect(currentId()).toBe('a');
    expect(upNext()).toEqual([]);
    expect(engine.pause).not.toHaveBeenCalled();
    expect(session().ended).toBeNull();

    // Two seconds behind the room: the song still isn't cut.
    at(96);
    hear(94);
    tick();
    expect(session().ended).toBeNull();

    at(102);
    engine.emit?.({ type: 'ended' });
    expect(session()).toMatchObject({
      roomId: null,
      ended: { name: 'Lo-fi', reason: 'stopped' },
    });
  });

  it("puts the listener's own queue back, paused where it was", () => {
    at(101);
    api.push?.(closing());
    expect(player().queue.map((s) => s.id)).toEqual(['own1', 'own2']);
    expect(player()).toMatchObject({ index: 1, positionSec: 12, isPlaying: false, roomId: null });
  });

  it('closes by itself when the queue runs out, with nothing from the creator', () => {
    at(320);
    tick();
    expect(session().ended).toMatchObject({ reason: 'ranOut' });
    expect(api.stopListening).toHaveBeenCalledWith('u2', 'u1');
  });

  it('closes when the room is deleted', () => {
    api.push?.(null);
    expect(session().ended).toMatchObject({ reason: 'deleted' });
  });
});

describe('leaving', () => {
  it('stops the music without a "room closed" message', () => {
    joinRoom(room(), ME);
    leaveRoom();
    expect(session()).toMatchObject({ roomId: null, ended: null });
    expect(player()).toMatchObject({ queue: [], isPlaying: false });
    expect(api.unsubscribe).toHaveBeenCalled();
    engine.load.mockClear();
    vi.advanceTimersByTime(60_000);
    expect(engine.load).not.toHaveBeenCalled();
  });

  it('leaves when the user plays something of their own, and keeps that playing', () => {
    joinRoom(room(), ME);
    player().playList([mine('x')], 0, LIBRARY_SOURCE);
    expect(session().roomId).toBeNull();
    expect(currentId()).toBe('x');
    expect(player().isPlaying).toBe(true);
    expect(useToastStore.getState().toasts.map((t) => t.message)).toEqual(['You left “Lo-fi”']);
  });

  it('keeps the own queue when going straight from one room to another', () => {
    player().playList([mine('own1')], 0, LIBRARY_SOURCE);
    joinRoom(room(), ME);
    joinRoom(room({ id: 'u3', ownerUid: 'u3', name: 'Rock', songs: [song('z')] }), ME);
    expect(currentId()).toBe('z');
    leaveRoom();
    expect(currentId()).toBe('own1');
  });
});
