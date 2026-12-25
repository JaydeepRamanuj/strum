import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePlayerStore } from '@/features/player/playerStore';
import { series } from '@/test/podcastFixtures';
import type { Song } from '@/types/song';
import { episodeSongs } from './episodeSongs';
import { SAVE_EVERY_MS, trackProgress } from './progressTracker';

vi.mock('@/features/offline/downloadsStore', () => ({
  isDownloaded: () => false,
  offlineAudioUrl: () => Promise.resolve(null),
}));

const queue = episodeSongs(series(['a', 'b']));
const save = vi.fn();
const isDone = vi.fn(() => false);
let stop: () => void;
const set = usePlayerStore.setState;

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  isDone.mockReturnValue(false);
  set({ queue, index: 0, positionSec: 0, durationSec: 1000, isPlaying: false, roomId: null });
  stop = trackProgress(save, isDone);
});
afterEach(() => {
  stop();
  vi.useRealTimers();
});

describe('trackProgress', () => {
  it('saves when an episode starts, on pause, and now and then in between', () => {
    set({ isPlaying: true });
    expect(save).toHaveBeenLastCalledWith('w1', 'a', { positionSec: 0, done: false });
    set({ positionSec: 5 });
    expect(save).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(SAVE_EVERY_MS);
    set({ positionSec: 20.4 });
    expect(save).toHaveBeenLastCalledWith('w1', 'a', { positionSec: 20, done: false });
    set({ positionSec: 30 });
    set({ isPlaying: false });
    expect(save).toHaveBeenLastCalledWith('w1', 'a', { positionSec: 30, done: false });
    expect(save).toHaveBeenCalledTimes(3);
  });

  it('marks an episode as finished near its end, once', () => {
    set({ isPlaying: true });
    set({ positionSec: 986 });
    expect(save).toHaveBeenLastCalledWith('w1', 'a', { positionSec: 986, done: true });
    set({ positionSec: 987 });
    expect(save).toHaveBeenCalledTimes(2);
  });

  it('saves by the clock and finishes by position, however fast it plays', () => {
    set({ isPlaying: true, speed: 2 });
    let at = 0;
    // Four position updates a second, each half a second further on.
    const play = (seconds: number) => {
      for (let i = 0; i < seconds * 4; i++) {
        vi.advanceTimersByTime(250);
        set({ positionSec: (at += 0.5) });
      }
    };
    play(45);
    expect(save.mock.calls.map((c) => c[2])).toEqual([
      { positionSec: 0, done: false },
      { positionSec: 30, done: false },
      { positionSec: 60, done: false },
      { positionSec: 90, done: false },
    ]);
    set({ positionSec: (at = 980) });
    save.mockClear();
    play(4);
    expect(save).toHaveBeenCalledWith('w1', 'a', { positionSec: 985, done: true });
    set({ index: 1, positionSec: 0, speed: 1 });
    expect(save.mock.calls.every((c) => c[1] !== 'a' || c[2].done)).toBe(true);
  });

  it('keeps an episode finished when it is heard again', () => {
    isDone.mockReturnValue(true);
    set({ isPlaying: true, positionSec: 100 });
    expect(save).toHaveBeenLastCalledWith('w1', 'a', { positionSec: 100, done: true });
  });

  it('saves the old episode before moving to the next', () => {
    set({ isPlaying: true });
    set({ positionSec: 400 });
    set({ index: 1, positionSec: 0 });
    expect(save.mock.calls.slice(1)).toEqual([
      ['w1', 'a', { positionSec: 400, done: false }],
      ['w1', 'b', { positionSec: 0, done: false }],
    ]);
  });

  it('saves when the app is hidden, but nothing for a restored episode nobody played', () => {
    set({ positionSec: 300 });
    window.dispatchEvent(new Event('pagehide'));
    expect(save).not.toHaveBeenCalled();
    set({ isPlaying: true });
    set({ positionSec: 310 });
    window.dispatchEvent(new Event('pagehide'));
    expect(save).toHaveBeenLastCalledWith('w1', 'a', { positionSec: 310, done: false });
  });

  it('ignores songs, and whatever plays in a room', () => {
    set({ queue: [{ ...queue[0], podcast: undefined } as Song], isPlaying: true });
    set({ queue, roomId: 'r1', positionSec: 50 });
    vi.advanceTimersByTime(SAVE_EVERY_MS);
    set({ positionSec: 60 });
    expect(save).not.toHaveBeenCalled();
  });
});
