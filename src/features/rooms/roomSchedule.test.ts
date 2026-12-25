import { describe, expect, it } from 'vitest';
import type { RoomSession, RoomSong } from '@/types/room';
import { startTimes } from './roomSchedule';

const song = (id: string, durationSec: number) => ({ id, durationSec }) as RoomSong;
const session = (over: Partial<RoomSession> = {}): RoomSession => ({
  songs: [song('a', 100), song('b', 200)],
  startedAtMs: 1000,
  closing: false,
  ...over,
});

describe('startTimes', () => {
  it('adds up from when the current song started, ending with when the room closes', () => {
    expect(startTimes(session(), 50_000)).toEqual([1000, 101_000, 301_000]);
  });

  it('counts from now for a room that has not started', () => {
    expect(startTimes(session({ startedAtMs: null }), 50_000)).toEqual([50_000, 150_000, 350_000]);
  });

  it('gives a song without a length one second, as the room does', () => {
    expect(startTimes(session({ songs: [song('a', 0)] }), 0)).toEqual([1000, 2000]);
  });
});
