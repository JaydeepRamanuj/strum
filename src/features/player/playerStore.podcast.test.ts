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
vi.mock('@/features/offline/downloadsStore', () => ({
  isDownloaded: () => false,
  offlineAudioUrl: () => Promise.resolve(null),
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
  });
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

  it('says that podcasts need a connection', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    store().playList(parts, 0, source);
    expect(store().isPlaying).toBe(false);
    expect(useToastStore.getState().toasts[0].message).toBe(
      "You're offline. Podcasts need a connection to play.",
    );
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
