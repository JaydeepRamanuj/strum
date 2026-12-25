import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useToastStore } from '@/components/toastStore';
import type { Song } from '@/types/song';

type EngineTestEvent = {
  type: string;
  positionSec?: number;
  durationSec?: number;
  code?: number;
  id?: string;
  playing?: boolean;
};

const engine = vi.hoisted(() => ({
  listeners: [] as Array<(e: EngineTestEvent) => void>,
  load: vi.fn(),
  play: vi.fn(),
  pause: vi.fn(),
  seek: vi.fn(),
  setVolume: vi.fn(),
  setMuted: vi.fn(),
  setNext: vi.fn(),
  hasLocal: vi.fn(() => false),
  subscribe: vi.fn(),
}));

vi.mock('./audioEngine', () => {
  engine.subscribe.mockImplementation((l: (typeof engine.listeners)[number]) => {
    engine.listeners.push(l);
    return () => undefined;
  });
  return { audioEngine: engine, MEDIA_ERR_DECODE: 3 };
});

const offline = vi.hoisted(() => ({ downloaded: new Set<string>() }));

vi.mock('@/features/offline/downloadsStore', () => ({
  isDownloaded: (id: string) => offline.downloaded.has(id),
  offlineAudioUrl: (id: string) =>
    Promise.resolve(offline.downloaded.has(id) ? `blob:offline/${id}` : null),
}));

vi.mock('@/config/cloudinary', () => ({
  streamUrl: (publicId: string) => `https://stream/${publicId}`,
  streamIsMp3: () => true,
}));

import {
  LIBRARY_SOURCE,
  RETRY_DELAYS_MS,
  setPlayCountedHandler,
  STALL_TIMEOUT_MS,
  usePlayerStore,
} from './playerStore';

const song = (id: string, durationSec = 200): Song =>
  ({
    id,
    title: `Song ${id}`,
    artist: 'Artist',
    album: null,
    durationSec,
    cloudinaryPublicId: `pid/${id}`,
    audioUrl: '',
    format: 'mp3',
    bytes: 1,
    coverPublicId: null,
    coverUrl: null,
    searchKeywords: [],
    deleted: false,
    isPublic: false,
    dupKey: null,
    createdAt: null,
  }) as Song;

const songs = ['a', 'b', 'c', 'd'].map((id) => song(id));
/** A track the engine was given, by URL. */
const trk = (url: string) => expect.objectContaining({ url });
const store = () => usePlayerStore.getState();
const emit = (e: EngineTestEvent) => engine.listeners.forEach((l) => l(e));
const currentId = () => store().queue[store().index]?.id;

/** A song that never started fails its first load and both retries. */
const failUntilSkipped = () => {
  emit({ type: 'error', code: 4 });
  vi.advanceTimersByTime(RETRY_DELAYS_MS[0]);
  emit({ type: 'error', code: 4 });
  vi.advanceTimersByTime(RETRY_DELAYS_MS[1]);
  emit({ type: 'error', code: 4 });
};

const setOnline = (online: boolean) => vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online);

const fetchMock = vi.fn();
const okResponse = (url: string) => ({
  ok: true,
  body: null,
  blob: () => Promise.resolve({ from: url }),
});

beforeEach(() => {
  offline.downloaded.clear();
  fetchMock.mockImplementation((url: string) => Promise.resolve(okResponse(url)));
  vi.stubGlobal('fetch', fetchMock);
  URL.createObjectURL = vi.fn(
    (blob) => `blob:preload/${(blob as unknown as { from: string }).from}`,
  );
  URL.revokeObjectURL = vi.fn();
  // Leave nothing behind from the previous test: no loaded object URL, timer or retry.
  store().playList([song('reset')], 0, LIBRARY_SOURCE);
  store().pause();
  vi.clearAllMocks();
  usePlayerStore.setState({
    queue: [],
    originalQueue: [],
    index: 0,
    isPlaying: false,
    isBuffering: false,
    needsTap: false,
    positionSec: 0,
    durationSec: 0,
    shuffle: false,
    repeat: 'off',
    source: null,
  });
  useToastStore.setState({ toasts: [] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('playList', () => {
  it('loads and plays the chosen song', () => {
    store().playList(songs, 2, LIBRARY_SOURCE);
    expect(currentId()).toBe('c');
    expect(engine.load).toHaveBeenLastCalledWith(trk('https://stream/pid/c'), 0);
    expect(engine.play).toHaveBeenCalled();
    expect(store().source).toEqual(LIBRARY_SOURCE);
  });

  it('ignores an empty list', () => {
    store().playList([], 0, LIBRARY_SOURCE);
    expect(store().queue).toHaveLength(0);
    expect(engine.load).not.toHaveBeenCalled();
  });
});

describe('next / prev', () => {
  it('next advances and stops at the end with repeat off', () => {
    store().playList(songs, 2, LIBRARY_SOURCE);
    store().next();
    expect(currentId()).toBe('d');
    store().next();
    expect(engine.pause).toHaveBeenCalled();
    expect(store().isPlaying).toBe(false);
    expect(currentId()).toBe('d');
  });

  it('next wraps around when repeat is all', () => {
    usePlayerStore.setState({ repeat: 'all' });
    store().playList(songs, 3, LIBRARY_SOURCE);
    store().next();
    expect(currentId()).toBe('a');
  });

  it('prev restarts a song that has played more than 3 seconds', () => {
    store().playList(songs, 1, LIBRARY_SOURCE);
    usePlayerStore.setState({ positionSec: 10 });
    store().prev();
    expect(engine.seek).toHaveBeenCalledWith(0);
    expect(currentId()).toBe('b');
  });

  it('prev goes back within the first 3 seconds', () => {
    store().playList(songs, 1, LIBRARY_SOURCE);
    store().playList(songs, 2, LIBRARY_SOURCE);
    usePlayerStore.setState({ positionSec: 1 });
    store().prev();
    expect(currentId()).toBe('b');
  });
});

describe('engine events', () => {
  it('repeat one replays the same song when it ends', () => {
    usePlayerStore.setState({ repeat: 'one' });
    store().playList(songs, 0, LIBRARY_SOURCE);
    vi.clearAllMocks();
    emit({ type: 'ended' });
    expect(engine.seek).toHaveBeenCalledWith(0);
    expect(engine.play).toHaveBeenCalled();
    expect(currentId()).toBe('a');
  });

  it('advances to the next song when one ends', () => {
    store().playList(songs, 0, LIBRARY_SOURCE);
    emit({ type: 'ended' });
    expect(currentId()).toBe('b');
  });

  it('stops after the last song when repeat is off', () => {
    store().playList(songs, 3, LIBRARY_SOURCE);
    emit({ type: 'ended' });
    expect(store().isPlaying).toBe(false);
  });

  it('marks playback blocked by the browser so the UI can ask for a tap', () => {
    store().playList(songs, 0, LIBRARY_SOURCE);
    emit({ type: 'blocked' });
    expect(store().needsTap).toBe(true);
    expect(store().isPlaying).toBe(false);
  });

  it('skips an unplayable song with a toast once its retries fail', () => {
    vi.useFakeTimers();
    store().playList(songs, 0, LIBRARY_SOURCE);
    emit({ type: 'error', code: 4 });
    expect(currentId()).toBe('a'); // first a retry, not a skip
    engine.load.mockClear();
    vi.advanceTimersByTime(RETRY_DELAYS_MS[0]);
    expect(engine.load).toHaveBeenCalledWith(trk('https://stream/pid/a'), 0);
    emit({ type: 'error', code: 4 });
    vi.advanceTimersByTime(RETRY_DELAYS_MS[1]);
    emit({ type: 'error', code: 4 });
    expect(currentId()).toBe('b');
    expect(useToastStore.getState().toasts[0].message).toMatch(/Song a/);
  });
});

describe('shuffle', () => {
  it('keeps the current song first and restores order when turned off', () => {
    store().playList(songs, 2, LIBRARY_SOURCE);
    store().toggleShuffle();
    expect(store().queue[0].id).toBe('c');
    expect(store().index).toBe(0);
    expect(
      store()
        .queue.map((s) => s.id)
        .sort(),
    ).toEqual(['a', 'b', 'c', 'd']);

    store().toggleShuffle();
    expect(store().queue.map((s) => s.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(currentId()).toBe('c');
  });
});

describe('queue operations', () => {
  it('playNext inserts directly after the current song', () => {
    store().playList(songs.slice(0, 2), 0, LIBRARY_SOURCE);
    store().playNext(song('x'));
    expect(store().queue.map((s) => s.id)).toEqual(['a', 'x', 'b']);
  });

  it('addToQueue appends to the end', () => {
    store().playList(songs.slice(0, 2), 0, LIBRARY_SOURCE);
    store().addToQueue(song('x'));
    expect(store().queue.map((s) => s.id)).toEqual(['a', 'b', 'x']);
  });

  it('removes only upcoming songs', () => {
    store().playList(songs.slice(0, 3), 0, LIBRARY_SOURCE);
    store().removeFromQueue(0);
    expect(store().queue.map((s) => s.id)).toEqual(['a', 'b', 'c']);
    store().removeFromQueue(1);
    expect(store().queue.map((s) => s.id)).toEqual(['a', 'c']);
  });

  it('moves upcoming songs and never ahead of the current one', () => {
    store().playList(songs, 0, LIBRARY_SOURCE);
    store().moveInQueue(3, 1);
    expect(store().queue.map((s) => s.id)).toEqual(['a', 'd', 'b', 'c']);
    store().moveInQueue(2, 0);
    expect(store().queue.map((s) => s.id)).toEqual(['a', 'b', 'd', 'c']);
  });

  it('clearQueue keeps the current song and what came before it', () => {
    store().playList(songs, 1, LIBRARY_SOURCE);
    store().clearQueue();
    expect(store().queue.map((s) => s.id)).toEqual(['a', 'b']);
  });
});

describe('repeat and volume', () => {
  it('cycles repeat off → all → one → off', () => {
    store().cycleRepeat();
    expect(store().repeat).toBe('all');
    store().cycleRepeat();
    expect(store().repeat).toBe('one');
    store().cycleRepeat();
    expect(store().repeat).toBe('off');
  });

  it('clamps volume to 0–1 and passes it to the engine', () => {
    store().setVolume(1.7);
    expect(store().volume).toBe(1);
    expect(engine.setVolume).toHaveBeenLastCalledWith(1);
  });
});

describe('restore', () => {
  it('puts a saved queue back paused at its position', () => {
    store().restore({
      songs: songs.slice(0, 2),
      index: 1,
      positionSec: 42,
      source: LIBRARY_SOURCE,
    });
    expect(currentId()).toBe('b');
    expect(store().positionSec).toBe(42);
    expect(engine.load).toHaveBeenLastCalledWith(trk('https://stream/pid/b'), 42);
    expect(engine.play).not.toHaveBeenCalled();
  });
});

describe('play counting (Top songs)', () => {
  const counted: string[] = [];
  beforeEach(() => {
    counted.length = 0;
    setPlayCountedHandler((song) => counted.push(song.id));
  });

  /** Plays the loaded song from `from` to `to` in half-second steps. */
  const listen = (from: number, to: number) => {
    for (let t = from; t <= to; t += 0.5) emit({ type: 'time', positionSec: t, durationSec: 200 });
  };

  it('counts a song once after 30 seconds of listening', () => {
    store().playList(songs, 0, LIBRARY_SOURCE);
    listen(0, 25);
    expect(counted).toEqual([]);
    listen(25.5, 60);
    expect(counted).toEqual(['a']);
  });

  it('does not count a song that was skipped early', () => {
    store().playList(songs, 0, LIBRARY_SOURCE);
    listen(0, 10);
    store().next();
    listen(0, 10);
    expect(counted).toEqual([]);
  });

  it('counts each song in the queue separately', () => {
    store().playList(songs, 0, LIBRARY_SOURCE);
    listen(0, 31);
    store().next();
    listen(0, 31);
    expect(counted).toEqual(['a', 'b']);
  });

  it('counts again when repeat one starts the song over', () => {
    usePlayerStore.setState({ repeat: 'one' });
    store().playList(songs, 0, LIBRARY_SOURCE);
    listen(0, 31);
    emit({ type: 'ended' });
    listen(0, 31);
    expect(counted).toEqual(['a', 'a']);
  });

  it('counts nothing once the handler is removed', () => {
    setPlayCountedHandler(null);
    store().playList(songs, 0, LIBRARY_SOURCE);
    listen(0, 40);
    expect(counted).toEqual([]);
  });
});

describe('playing while offline', () => {
  it('stops with an offline message when nothing is downloaded', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    store().playList(songs, 0, LIBRARY_SOURCE);

    expect(currentId()).toBe('a'); // did not skip ahead
    expect(store().isPlaying).toBe(false);
    expect(engine.load).not.toHaveBeenCalled();
    expect(engine.pause).toHaveBeenCalled();
    expect(useToastStore.getState().toasts.map((t) => t.message)).toContain(
      "You're offline. Download songs while you're online to listen without a connection.",
    );
    vi.restoreAllMocks();
  });

  it('skips to the next downloaded song', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    offline.downloaded.add('c');
    store().playList(songs, 0, LIBRARY_SOURCE);
    expect(currentId()).toBe('c');
    await vi.waitFor(() => expect(engine.load).toHaveBeenCalledWith(trk('blob:offline/c'), 0));
    expect(engine.play).toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it('moves on to a downloaded song when streaming fails offline', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
    offline.downloaded.add('d');
    store().playList(songs, 0, LIBRARY_SOURCE);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    emit({ type: 'error' });
    expect(currentId()).toBe('d');
    await vi.waitFor(() => expect(engine.load).toHaveBeenLastCalledWith(trk('blob:offline/d'), 0));
    vi.restoreAllMocks();
  });

  it('still skips an unplayable song when online', () => {
    vi.useFakeTimers();
    setOnline(true);
    store().playList(songs, 0, LIBRARY_SOURCE);
    failUntilSkipped();
    expect(currentId()).toBe('b');
  });

  it('waits for the connection mid-song and resumes at the same spot', () => {
    store().playList(songs, 0, LIBRARY_SOURCE);
    emit({ type: 'playing' });
    emit({ type: 'time', positionSec: 42, durationSec: 200 });
    setOnline(false);
    emit({ type: 'error', code: 2 });

    expect(currentId()).toBe('a');
    expect(store().isPlaying).toBe(true);
    expect(store().isBuffering).toBe(true);
    engine.load.mockClear();

    setOnline(true);
    window.dispatchEvent(new Event('online'));
    expect(engine.load).toHaveBeenCalledWith(trk('https://stream/pid/a'), 42);
    expect(engine.play).toHaveBeenCalled();
  });

  it('when a song ends offline with nothing downloaded, plays the next one once back online', () => {
    store().playList(songs, 0, LIBRARY_SOURCE);
    engine.load.mockClear();
    setOnline(false);
    emit({ type: 'ended' });

    expect(currentId()).toBe('b');
    expect(store().isPlaying).toBe(true);
    expect(engine.load).not.toHaveBeenCalled();
    expect(useToastStore.getState().toasts).toHaveLength(0);

    setOnline(true);
    window.dispatchEvent(new Event('online'));
    expect(engine.load).toHaveBeenCalledWith(trk('https://stream/pid/b'), 0);
  });

  it('pausing while waiting for the connection stays paused when it returns', () => {
    store().playList(songs, 0, LIBRARY_SOURCE);
    emit({ type: 'playing' });
    setOnline(false);
    emit({ type: 'error', code: 2 });
    store().pause();
    expect(store().isBuffering).toBe(false);
    engine.load.mockClear();

    setOnline(true);
    window.dispatchEvent(new Event('online'));
    expect(engine.load).not.toHaveBeenCalled();
  });
});

describe('recovering from errors online', () => {
  it('reloads a song that was playing at the same position and keeps playing', () => {
    vi.useFakeTimers();
    store().playList(songs, 0, LIBRARY_SOURCE);
    emit({ type: 'playing' });
    emit({ type: 'time', positionSec: 42, durationSec: 200 });
    engine.play.mockClear();

    emit({ type: 'error', code: 2 });
    expect(store().isPlaying).toBe(true);
    expect(store().isBuffering).toBe(true);

    vi.advanceTimersByTime(RETRY_DELAYS_MS[0]);
    expect(engine.load).toHaveBeenLastCalledWith(trk('https://stream/pid/a'), 42);
    expect(engine.play).toHaveBeenCalled();
    expect(currentId()).toBe('a');
  });

  it('retries sooner when the connection comes back', () => {
    vi.useFakeTimers();
    store().playList(songs, 0, LIBRARY_SOURCE);
    emit({ type: 'playing' });
    emit({ type: 'time', positionSec: 10, durationSec: 200 });
    emit({ type: 'error', code: 2 });
    engine.load.mockClear();
    window.dispatchEvent(new Event('online'));
    expect(engine.load).toHaveBeenCalledWith(trk('https://stream/pid/a'), 10);
  });

  it('stops instead of skipping a song that played, and play loads it again where it was', () => {
    vi.useFakeTimers();
    store().playList(songs, 0, LIBRARY_SOURCE);
    emit({ type: 'playing' });
    emit({ type: 'time', positionSec: 42, durationSec: 200 });
    for (const delay of RETRY_DELAYS_MS) {
      emit({ type: 'error', code: 2 });
      vi.advanceTimersByTime(delay);
    }
    emit({ type: 'error', code: 2 });

    expect(currentId()).toBe('a');
    expect(store().isPlaying).toBe(false);
    expect(useToastStore.getState().toasts.map((t) => t.message)).toContain(
      'Lost the connection. Press play to try again.',
    );

    engine.load.mockClear();
    store().play();
    expect(engine.load).toHaveBeenCalledWith(trk('https://stream/pid/a'), 42);
    expect(store().isPlaying).toBe(true);
  });

  it('skips a broken file (decode error) without retrying', () => {
    vi.useFakeTimers();
    store().playList(songs, 0, LIBRARY_SOURCE);
    emit({ type: 'error', code: 3 });
    expect(currentId()).toBe('b');
  });
});

describe('downloaded songs', () => {
  it('plays the copy on this device instead of streaming, even online', async () => {
    offline.downloaded.add('b');
    store().playList(songs, 1, LIBRARY_SOURCE);
    await vi.waitFor(() => expect(engine.load).toHaveBeenCalledWith(trk('blob:offline/b'), 0));
    expect(engine.load).not.toHaveBeenCalledWith(trk('https://stream/pid/b'), 0);
  });

  it('a slow offline read does not load over a newer song', async () => {
    offline.downloaded.add('a');
    store().playList(songs, 0, LIBRARY_SOURCE);
    store().next(); // b streams right away
    await Promise.resolve();
    await Promise.resolve();
    expect(engine.load).toHaveBeenLastCalledWith(trk('https://stream/pid/b'), 0);
    expect(engine.load).not.toHaveBeenCalledWith(trk('blob:offline/a'), 0);
  });
});

/** Loads song `index`, starts it and moves to `positionSec`. */
const playTo = (positionSec: number, index = 0, list = songs) => {
  store().playList(list, index, LIBRARY_SOURCE);
  emit({ type: 'playing' });
  emit({ type: 'time', positionSec, durationSec: 200 });
};

describe('stall watchdog', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it.each(['waiting', 'stalled'])('reloads at the same position after a long %s', (type) => {
    playTo(42);
    emit({ type });
    engine.load.mockClear();

    vi.advanceTimersByTime(STALL_TIMEOUT_MS + RETRY_DELAYS_MS[0]);
    expect(engine.load).toHaveBeenCalledWith(trk('https://stream/pid/a'), 42);
    expect(store().isPlaying).toBe(true);
  });

  it('catches a load that never reports anything', () => {
    store().playList(songs, 0, LIBRARY_SOURCE);
    engine.load.mockClear();
    vi.advanceTimersByTime(STALL_TIMEOUT_MS + RETRY_DELAYS_MS[0]);
    expect(engine.load).toHaveBeenCalledWith(trk('https://stream/pid/a'), 0);
  });

  it.each([
    ['playing starts again', () => emit({ type: 'playing' })],
    ['the position moves', () => emit({ type: 'time', positionSec: 43, durationSec: 200 })],
    ['the user pauses', () => store().pause()],
    ['the browser pauses', () => emit({ type: 'paused' })],
  ])('does nothing once %s', (_name, act) => {
    playTo(42);
    emit({ type: 'stalled' });
    act();
    engine.load.mockClear();
    vi.advanceTimersByTime(STALL_TIMEOUT_MS * 3);
    expect(engine.load).not.toHaveBeenCalled();
  });
});

describe('stall reports while a retry is pending', () => {
  it('do not use up more retries', () => {
    vi.useFakeTimers();
    playTo(42);
    for (const delay of RETRY_DELAYS_MS.slice(0, 5)) {
      emit({ type: 'error', code: 2 });
      vi.advanceTimersByTime(delay);
    }
    emit({ type: 'error', code: 2 }); // the last retry is 30 s away
    emit({ type: 'stalled' });
    engine.load.mockClear();
    vi.advanceTimersByTime(RETRY_DELAYS_MS[5]);
    expect(engine.load).toHaveBeenCalledTimes(1);
    expect(store().isPlaying).toBe(true);
  });
});

describe('auto-advance patience', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    store().playList(songs, 0, LIBRARY_SOURCE);
    emit({ type: 'ended' });
  });

  it('gives a song reached automatically the long retry budget before skipping it', () => {
    for (const delay of RETRY_DELAYS_MS) {
      emit({ type: 'error', code: 4 });
      vi.advanceTimersByTime(delay);
      expect(currentId()).toBe('b');
    }
    emit({ type: 'error', code: 4 });
    expect(currentId()).toBe('c');
  });

  it('still skips a broken file right away', () => {
    emit({ type: 'error', code: 3 });
    expect(currentId()).toBe('c');
  });
});

describe('recovering when the app comes back', () => {
  const comeBack = () => document.dispatchEvent(new Event('visibilitychange'));

  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
  });

  it('retries at once instead of waiting for the timer', () => {
    playTo(42);
    emit({ type: 'error', code: 2 });
    engine.load.mockClear();
    comeBack();
    expect(engine.load).toHaveBeenCalledWith(trk('https://stream/pid/a'), 42);
  });

  it.each([
    ['the app is shown', comeBack],
    ['the connection returns', () => window.dispatchEvent(new Event('online'))],
  ])('reloads a stall whose timer was frozen when %s', (_name, act) => {
    playTo(42);
    emit({ type: 'waiting' });
    engine.load.mockClear();
    // Time passes without timers running, as in a suspended app.
    vi.setSystemTime(Date.now() + STALL_TIMEOUT_MS);
    act();
    expect(engine.load).toHaveBeenCalledWith(trk('https://stream/pid/a'), 42);
  });

  it('leaves a healthy or paused player alone', () => {
    playTo(42);
    engine.load.mockClear();
    comeBack();
    emit({ type: 'error', code: 2 });
    store().pause();
    comeBack();
    expect(engine.load).not.toHaveBeenCalled();
  });
});

describe('next song for the engine', () => {
  it('is handed over from the middle of the song, not before', () => {
    playTo(50);
    expect(engine.setNext).not.toHaveBeenCalledWith(trk('https://stream/pid/b'));
    emit({ type: 'time', positionSec: 100, durationSec: 200 });
    expect(engine.setNext).toHaveBeenLastCalledWith(trk('https://stream/pid/b'));
  });

  it('follows the queue when another song is queued next', () => {
    playTo(150);
    store().playNext(song('x'));
    expect(engine.setNext).toHaveBeenLastCalledWith(trk('https://stream/pid/x'));
  });

  it('is the song itself under repeat one', () => {
    usePlayerStore.setState({ repeat: 'one' });
    playTo(150);
    expect(engine.setNext).toHaveBeenLastCalledWith(trk('https://stream/pid/a'));
  });

  it('is cleared when the queue changes before the middle', () => {
    playTo(50);
    engine.setNext.mockClear();
    store().playNext(song('x'));
    expect(engine.setNext).toHaveBeenLastCalledWith(null);
  });

  it('is nothing after the last song with repeat off', () => {
    playTo(150, 3);
    expect(engine.setNext).not.toHaveBeenCalledWith(expect.anything());
  });

  it('is the downloaded copy when there is one', async () => {
    offline.downloaded.add('b');
    playTo(150);
    await vi.waitFor(() => expect(engine.setNext).toHaveBeenLastCalledWith(trk('blob:offline/b')));
  });

  it('is not streamed while offline', () => {
    setOnline(false);
    playTo(150);
    expect(engine.setNext).not.toHaveBeenCalledWith(trk('https://stream/pid/b'));
  });
});

describe('moving into the next song without a reload', () => {
  it('only changes the current song', () => {
    playTo(150);
    engine.load.mockClear();
    emit({ type: 'advanced', id: 'b', playing: true });
    expect(currentId()).toBe('b');
    expect(engine.load).not.toHaveBeenCalled();
    expect(store()).toMatchObject({ positionSec: 0, isPlaying: true, isBuffering: false });
  });

  it('gets the song after it ready once it plays', () => {
    playTo(150);
    fetchMock.mockClear();
    emit({ type: 'advanced', id: 'b', playing: true });
    expect(fetchMock).toHaveBeenCalledWith('https://stream/pid/c', expect.anything());
  });

  it('reloads the song if it never starts', () => {
    vi.useFakeTimers();
    playTo(150);
    emit({ type: 'advanced', id: 'b', playing: false });
    expect(store().isBuffering).toBe(true);
    engine.load.mockClear();
    vi.advanceTimersByTime(STALL_TIMEOUT_MS + RETRY_DELAYS_MS[0]);
    expect(engine.load).toHaveBeenCalledWith(trk('https://stream/pid/b'), 0);
  });

  it('stays on the song under repeat one', () => {
    usePlayerStore.setState({ repeat: 'one' });
    playTo(150);
    emit({ type: 'advanced', id: 'a', playing: true });
    expect(currentId()).toBe('a');
    expect(store().positionSec).toBe(0);
  });

  it('finds the song if the queue changed just before', () => {
    playTo(150);
    emit({ type: 'advanced', id: 'c', playing: true });
    expect(currentId()).toBe('c');
  });

  it('loads the right song if the one played is no longer queued', () => {
    playTo(150);
    emit({ type: 'advanced', id: 'gone', playing: true });
    expect(currentId()).toBe('b');
    expect(engine.load).toHaveBeenLastCalledWith(trk('https://stream/pid/b'), 0);
  });

  it('counts a play of the new song afresh', () => {
    const counted = vi.fn();
    setPlayCountedHandler(counted);
    playTo(150);
    emit({ type: 'advanced', id: 'b', playing: true });
    for (let t = 1; t <= 40; t++) emit({ type: 'time', positionSec: t, durationSec: 200 });
    expect(counted).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }));
    setPlayCountedHandler(null);
  });
});

describe('warming the next transcode', () => {
  const warmUp = [{ mode: 'cors', headers: { Range: 'bytes=0-1' } }] as const;

  it('asks for the next song once a song starts playing', () => {
    store().playList(songs, 0, LIBRARY_SOURCE);
    expect(fetchMock).not.toHaveBeenCalled();
    emit({ type: 'playing' });
    emit({ type: 'playing' }); // after buffering: not a new song
    expect(fetchMock.mock.calls).toEqual([['https://stream/pid/b', ...warmUp]]);
  });

  it('wraps to the first song with repeat all', () => {
    usePlayerStore.setState({ repeat: 'all' });
    store().playList(songs, 3, LIBRARY_SOURCE);
    emit({ type: 'playing' });
    expect(fetchMock).toHaveBeenCalledWith('https://stream/pid/a', ...warmUp);
  });

  it('skips a downloaded song', () => {
    offline.downloaded.add('b');
    store().playList(songs, 0, LIBRARY_SOURCE);
    emit({ type: 'playing' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('play after the queue ended', () => {
  it('starts again from the first song', () => {
    store().playList(songs, 3, LIBRARY_SOURCE);
    emit({ type: 'ended' });
    store().play();
    expect(currentId()).toBe('a');
    expect(engine.load).toHaveBeenLastCalledWith(trk('https://stream/pid/a'), 0);
  });

  it('carries on with a song added after the end', () => {
    store().playList(songs, 3, LIBRARY_SOURCE);
    emit({ type: 'ended' });
    store().addToQueue(song('x'));
    store().play();
    expect(currentId()).toBe('x');
  });

  it('resumes the last song if the user seeked back into it', () => {
    store().playList(songs, 3, LIBRARY_SOURCE);
    emit({ type: 'ended' });
    store().seek(20);
    store().play();
    expect(currentId()).toBe('d');
  });
});

describe('pressing play while offline', () => {
  it('keeps the position while waiting for the connection', () => {
    playTo(42);
    setOnline(false);
    emit({ type: 'error', code: 2 });
    store().pause();
    engine.load.mockClear();

    store().play();
    expect(engine.load).not.toHaveBeenCalled();
    expect(store().positionSec).toBe(42);

    setOnline(true);
    window.dispatchEvent(new Event('online'));
    expect(engine.load).toHaveBeenCalledWith(trk('https://stream/pid/a'), 42);
  });

  it('loads a queue restored offline at its saved position later', () => {
    setOnline(false);
    store().restore({ songs, index: 1, positionSec: 42, source: LIBRARY_SOURCE });
    setOnline(true);
    store().play();
    expect(engine.load).toHaveBeenLastCalledWith(trk('https://stream/pid/b'), 42);
  });
});

describe('listening in a room', () => {
  const room = { id: 'r1', name: 'Lo-fi' };
  const enter = (list = songs, at = 42) => store().enterRoom(room, list, at);

  it("plays the room's song from where the room is, with shuffle and repeat off", () => {
    store().toggleShuffle();
    store().cycleRepeat();
    enter();
    expect(engine.load).toHaveBeenLastCalledWith(trk('https://stream/pid/a'), 42);
    expect(engine.play).toHaveBeenCalled();
    expect(store()).toMatchObject({
      roomId: 'r1',
      index: 0,
      shuffle: false,
      repeat: 'off',
      source: { type: 'room', id: 'r1', name: 'Lo-fi' },
    });
  });

  it('gives a listener no way to change the music', () => {
    enter();
    engine.load.mockClear();
    const before = store().queue;
    store().next();
    store().prev();
    store().seek(5);
    store().toggleShuffle();
    store().cycleRepeat();
    store().playNext(song('x'));
    store().addToQueue(song('x'));
    store().removeFromQueue(1);
    store().moveInQueue(1, 2);
    store().clearQueue();
    expect(engine.load).not.toHaveBeenCalled();
    expect(engine.seek).not.toHaveBeenCalled();
    expect(store().queue).toBe(before);
    expect(store()).toMatchObject({ index: 0, shuffle: false, repeat: 'off', roomId: 'r1' });
  });

  it('follows changes to what is up next without touching the current song', () => {
    enter();
    engine.load.mockClear();
    store().setRoomUpcoming([songs[3]]);
    expect(store().queue.map((s) => s.id)).toEqual(['a', 'd']);
    expect(engine.load).not.toHaveBeenCalled();
  });

  it('leaves the room when the user plays something else', () => {
    enter();
    store().playList([song('x')], 0, LIBRARY_SOURCE);
    expect(store()).toMatchObject({ roomId: null, source: LIBRARY_SOURCE });
    store().seek(5);
    expect(engine.seek).toHaveBeenLastCalledWith(5);
  });

  it("puts the user's own queue back, paused, when the room is over", () => {
    enter();
    store().exitRoom({ songs: [songs[1], songs[2]], index: 1, positionSec: 30, source: null });
    expect(engine.pause).toHaveBeenCalled();
    expect(store().queue.map((s) => s.id)).toEqual(['b', 'c']);
    expect(store()).toMatchObject({ roomId: null, index: 1, positionSec: 30, isPlaying: false });
  });

  it('leaves an empty player when the user had nothing queued', () => {
    enter();
    store().exitRoom(null);
    expect(store()).toMatchObject({ roomId: null, queue: [], isPlaying: false, source: null });
  });

  it("doesn't start over when the room's queue has run out", () => {
    enter([songs[0]]);
    emit({ type: 'ended' });
    engine.load.mockClear();
    store().play();
    expect(engine.load).not.toHaveBeenCalled();
    expect(store().isPlaying).toBe(false);
  });
});
