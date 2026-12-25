import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useToastStore } from '@/components/toastStore';
import { episodeSongs } from '@/features/podcasts/episodeSongs';
import { episode, series } from '@/test/podcastFixtures';
import type { Song } from '@/types/song';

type EngineTestEvent = { type: string; positionSec?: number; durationSec?: number; code?: number };

const engine = vi.hoisted(() => ({
  listeners: [] as Array<(e: EngineTestEvent) => void>,
  load: vi.fn(),
  play: vi.fn(),
  pause: vi.fn(),
  seek: vi.fn(),
  setVolume: vi.fn(),
  setMuted: vi.fn(),
  setRate: vi.fn(),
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
const downloaded = vi.hoisted(() => new Set<string>());
vi.mock('@/features/offline/downloadsStore', () => ({
  isDownloaded: (id: string) => downloaded.has(id),
  offlineAudioUrl: (id: string) => Promise.resolve(downloaded.has(id) ? `blob:${id}` : null),
}));
vi.mock('@/config/cloudinary', () => ({
  streamUrl: (publicId: string) => `https://stream/${publicId}`,
  streamIsMp3: () => true,
}));
const warm = vi.hoisted(() => vi.fn());
vi.mock('./nextTrack', () => ({ warmStream: warm }));

import { LIBRARY_SOURCE, setResumePoint, usePlayerStore } from './playerStore';

const store = () => usePlayerStore.getState();
const emit = (e: EngineTestEvent) => engine.listeners.forEach((l) => l(e));
const currentId = () => store().queue[store().index]?.id;
const source = { type: 'podcast' as const, id: 'w1', name: 'AI, Explained' };
const parts = episodeSongs(series(['a', 'b', 'c']));
const song = { ...parts[0], id: 's1', title: 'A song', podcast: undefined } as Song;
const lastLoad = () => engine.load.mock.lastCall as [{ url: string }, number];

let places: Record<string, number> = {};

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  engine.hasLocal.mockReturnValue(false);
  places = {};
  downloaded.clear();
  localStorage.clear();
  setResumePoint((s) => places[s.id] ?? 0);
  useToastStore.setState({ toasts: [] });
  usePlayerStore.setState({
    queue: [],
    originalQueue: [],
    index: 0,
    isPlaying: false,
    positionSec: 0,
    shuffle: false,
    repeat: 'off',
    source: null,
    roomId: null,
    speed: 1,
  });
  vi.clearAllMocks();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('podcasts in the player', () => {
  it('keeps the parts in order with shuffle on, and shuffles songs again afterwards', () => {
    usePlayerStore.setState({ shuffle: true });
    store().playList(parts, 1, source);
    expect(store().queue.map((s) => s.id)).toEqual(['a', 'b', 'c']);
    expect(currentId()).toBe('b');
    store().toggleShuffle();
    store().cycleRepeat();
    expect(store()).toMatchObject({ shuffle: true, repeat: 'off' });

    vi.spyOn(Math, 'random').mockReturnValue(0);
    const songs = ['1', '2', '3', '4'].map((id) => ({ ...song, id }));
    store().playList(songs, 0, LIBRARY_SOURCE);
    expect(store().queue.map((s) => s.id)).not.toEqual(['1', '2', '3', '4']);
  });

  it('starts an episode where it was left, also when it comes up next', () => {
    places = { b: 300, c: 40 };
    store().playList(parts, 1, source);
    expect(lastLoad()[1]).toBe(300);
    expect(store().positionSec).toBe(300);
    emit({ type: 'playing' });
    emit({ type: 'ended' });
    expect(currentId()).toBe('c');
    expect(lastLoad()[1]).toBe(40);
  });

  it('never shows a new episode at the old one’s position', () => {
    const seen: string[] = [];
    store().playList(parts, 0, source);
    emit({ type: 'time', positionSec: 990, durationSec: 995 });
    const stop = usePlayerStore.subscribe((s) =>
      seen.push(`${s.queue[s.index].id}@${s.positionSec}/${s.durationSec}`),
    );
    emit({ type: 'ended' });
    stop();
    expect(seen.filter((x) => x.startsWith('b@'))).not.toHaveLength(0);
    expect(seen.filter((x) => x.startsWith('b@') && x !== 'b@0/1000')).toEqual([]);
  });

  it('stops after the last part even with repeat on', () => {
    usePlayerStore.setState({ repeat: 'all' });
    store().playList(parts, 2, source);
    emit({ type: 'playing' });
    emit({ type: 'ended' });
    expect(store()).toMatchObject({ index: 2, isPlaying: false });
    // Play then replays that part rather than going back to part 1.
    store().play();
    expect(currentId()).toBe('c');
    expect(store().isPlaying).toBe(true);
  });

  it('goes to the previous part without rewinding, and stays put at either end', () => {
    store().playList(parts, 1, source);
    emit({ type: 'playing' });
    emit({ type: 'time', positionSec: 500, durationSec: 1000 });
    store().prev();
    expect(currentId()).toBe('a');
    emit({ type: 'playing' });
    emit({ type: 'time', positionSec: 500, durationSec: 1000 });
    store().prev();
    expect(currentId()).toBe('a');
    expect(engine.seek).not.toHaveBeenCalled();

    store().playList(parts, 2, source);
    store().next();
    expect(store()).toMatchObject({ index: 2, isPlaying: true });
  });

  it('streams the original MP3 or M4A, and Cloudinary’s copy of other formats', () => {
    store().playList(parts, 0, source);
    expect(lastLoad()[0]).toMatchObject({ url: parts[0].audioUrl, mp3: true, progressive: true });

    const files = series([], {
      episodes: [episode('m', { format: 'm4a' }), episode('w', { format: 'wav' })],
    });
    store().playList(episodeSongs(files), 0, source);
    expect(lastLoad()[0]).toMatchObject({ mp3: false, progressive: true });
    expect(lastLoad()[0].url).toBe(files.episodes[0].audioUrl);
    store().next();
    expect(lastLoad()[0]).toMatchObject({ url: 'https://stream/pid/w', mp3: true });
  });

  it('gets the next part ready only near the end, and not if it was left part-way', () => {
    store().playList(parts, 0, source);
    emit({ type: 'playing' });
    engine.setNext.mockClear();
    emit({ type: 'time', positionSec: 600, durationSec: 1000 });
    expect(engine.setNext).not.toHaveBeenCalled();
    emit({ type: 'time', positionSec: 900, durationSec: 1000 });
    expect(engine.setNext).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'b' }));

    places = { b: 300 };
    store().playList(parts, 0, source);
    emit({ type: 'playing' });
    engine.setNext.mockClear();
    emit({ type: 'time', positionSec: 900, durationSec: 1000 });
    expect(engine.setNext).not.toHaveBeenCalled();
    expect(warm).not.toHaveBeenCalled();
  });

  it('doesn’t join an episode onto the continuous stream of a song', () => {
    store().playList([song, parts[0]], 0, LIBRARY_SOURCE);
    emit({ type: 'playing' });
    engine.setNext.mockClear();
    emit({ type: 'time', positionSec: 990, durationSec: 1000 });
    expect(engine.setNext).not.toHaveBeenCalled();
  });

  it('stops at an episode that can’t play instead of skipping it', () => {
    store().playList(parts, 0, source);
    emit({ type: 'error', code: 3 });
    expect(store()).toMatchObject({ index: 0, isPlaying: false });
    expect(useToastStore.getState().toasts[0].message).toContain('Episode a');
  });

  it('follows edits to the series that is playing, around the current part', () => {
    store().playList([...parts, song], 1, source);
    emit({ type: 'playing' });
    emit({ type: 'time', positionSec: 120, durationSec: 1000 });
    engine.load.mockClear();
    store().syncEpisodes(episodeSongs(series(['b', 'd', 'a'])));
    expect(store().queue.map((s) => s.id)).toEqual(['b', 'd', 'a', 's1']);
    expect(store()).toMatchObject({ index: 0, positionSec: 120, isPlaying: true });
    expect(store().queue[0].podcast?.part).toBe(1);
    expect(engine.load).not.toHaveBeenCalled();

    // The current part was deleted, or it is another podcast: nothing changes.
    const before = store().queue;
    store().syncEpisodes(episodeSongs(series(['d', 'a'])));
    store().syncEpisodes(episodeSongs(series(['b'], { id: 'w2' })));
    expect(store().queue).toBe(before);
  });
});

describe('playback speed', () => {
  const rate = () => engine.setRate.mock.lastCall?.[0] as number | undefined;

  it('applies to episodes, before they load, and is remembered', () => {
    store().setSpeed(1.5);
    expect(engine.setRate).not.toHaveBeenCalled();
    store().playList(parts, 0, source);
    expect(rate()).toBe(1.5);
    expect(engine.setRate.mock.invocationCallOrder[0]).toBeLessThan(
      engine.load.mock.invocationCallOrder[0],
    );
    store().setSpeed(2);
    expect(rate()).toBe(2);
    expect(localStorage.getItem('strum.player.speed')).toBe('2');
  });

  it('goes back to 1× for a song after an episode, joined on or not', () => {
    usePlayerStore.setState({ speed: 2 });
    store().playList([parts[2], song], 0, source);
    emit({ type: 'playing' });
    emit({ type: 'ended' });
    expect(currentId()).toBe('s1');
    expect(rate()).toBe(1);

    store().playList([parts[2], song], 0, source);
    expect(rate()).toBe(2);
    emit({ type: 'playing' });
    emit({ type: 'advanced', id: 's1', playing: true } as EngineTestEvent);
    expect(rate()).toBe(1);
  });

  it('is 1× in a room, and back for the episode afterwards', () => {
    usePlayerStore.setState({ speed: 2 });
    store().playList(parts, 0, source);
    store().enterRoom({ id: 'r1', name: 'Room' }, [song], 10);
    expect(rate()).toBe(1);
    store().exitRoom({ songs: parts, index: 0, positionSec: 5, source });
    expect(rate()).toBe(2);
  });

  it('gets the next part ready earlier, as the end comes sooner', () => {
    usePlayerStore.setState({ speed: 2 });
    store().playList(parts, 0, source);
    emit({ type: 'playing' });
    engine.setNext.mockClear();
    emit({ type: 'time', positionSec: 700, durationSec: 1000 });
    expect(engine.setNext).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'b' }));
  });
});

describe('podcasts without a connection', () => {
  const online = (value: boolean) => vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(value);
  const message = () => useToastStore.getState().toasts.at(-1)?.message;
  beforeEach(() => online(false));

  it('plays a downloaded part from where it was left', async () => {
    downloaded.add('b');
    places = { b: 300 };
    store().playList(parts, 1, source);
    await vi.advanceTimersByTimeAsync(0);
    expect(lastLoad()).toEqual([
      expect.objectContaining({ id: 'b', url: 'blob:b', progressive: true }),
      300,
    ]);
  });

  it('refuses a part that isn’t downloaded, and loads it once back online', () => {
    downloaded.add('b');
    store().playList(parts, 0, source);
    expect(store()).toMatchObject({ index: 0, isPlaying: false });
    expect(message()).toBe('You\'re offline, and "Episode a" isn\'t downloaded.');
    online(true);
    store().play();
    expect(lastLoad()[0]).toMatchObject({ id: 'a' });
  });

  it('ignores what the old episode still reports while the new one isn’t loaded', async () => {
    downloaded.add('a').add('c');
    store().playList(parts, 0, source);
    await vi.advanceTimersByTimeAsync(0);
    emit({ type: 'playing' });
    emit({ type: 'time', positionSec: 990, durationSec: 1000 });
    expect(store().positionSec).toBe(990);

    // Not downloaded: nothing replaces the old episode, which reports its place once more on pause.
    store().next();
    emit({ type: 'time', positionSec: 991, durationSec: 1000 });
    expect(store()).toMatchObject({ index: 1, positionSec: 0 });

    // Downloaded: the old one plays on until the copy has been read.
    store().next();
    emit({ type: 'time', positionSec: 992, durationSec: 1000 });
    emit({ type: 'ended' });
    expect(store()).toMatchObject({ index: 2, positionSec: 0, isPlaying: true });
    await vi.advanceTimersByTimeAsync(0);
    emit({ type: 'time', positionSec: 3, durationSec: 1000 });
    expect(store().positionSec).toBe(3);
  });

  it('waits at the next part rather than jumping over it', async () => {
    downloaded.add('a').add('c');
    store().playList(parts, 0, source);
    await vi.advanceTimersByTimeAsync(0);
    emit({ type: 'playing' });
    emit({ type: 'ended' });
    expect(store()).toMatchObject({ index: 1, isPlaying: true, isBuffering: true });
    expect(message()).toContain('"Episode b" isn\'t downloaded');
    online(true);
    window.dispatchEvent(new Event('online'));
    expect(lastLoad()[0]).toMatchObject({ id: 'b' });
  });

  it('doesn’t go past or back to an episode when looking for a song to play', () => {
    const other = { ...song, id: 's2' };
    downloaded.add('b');
    // Part 1 comes first and isn't downloaded, though part 2 is.
    store().playList([song, parts[0], parts[1]], 0, LIBRARY_SOURCE);
    expect(store()).toMatchObject({ index: 0, isPlaying: false });
    store().playList([parts[1], song], 1, source);
    expect(store()).toMatchObject({ index: 1, isPlaying: false });
    places = { b: 40 };
    store().playList([song, parts[1]], 0, LIBRARY_SOURCE);
    expect(store()).toMatchObject({ index: 1, positionSec: 40 });
    downloaded.add('s2');
    store().playList([song, other, parts[1]], 0, LIBRARY_SOURCE);
    expect(currentId()).toBe('s2');
  });
});
