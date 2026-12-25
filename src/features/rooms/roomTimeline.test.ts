import { describe, expect, it } from 'vitest';
import type { RoomSession, RoomSong } from '@/types/room';
import {
  addSongs,
  currentSession,
  isLive,
  moveUpcoming,
  removeUpcoming,
  reopenSession,
  roomPosition,
  skipSong,
  startSession,
  stopSession,
} from './roomTimeline';

const song = (id: string, durationSec = 100) => ({ id, title: id, durationSec }) as RoomSong;
const T = 1_000_000;
const session = (over: Partial<RoomSession> = {}): RoomSession => ({
  songs: [song('a'), song('b', 50), song('c')],
  startedAtMs: T,
  closing: false,
  ...over,
});
const ids = (s: RoomSession) => s.songs.map((x) => x.id);
const at = (sec: number) => T + sec * 1000;

describe('roomPosition', () => {
  it.each([
    [0, 0, 0],
    [99, 0, 99],
    [100, 1, 0],
    [149.5, 1, 49.5],
    [150, 2, 0],
    [249, 2, 99],
  ])('%d s in → song %d at %d s', (sec, index, positionSec) => {
    expect(roomPosition(session(), at(sec))).toEqual({ index, positionSec });
  });

  it('is null once the queue has run out, or before the room is started', () => {
    expect(roomPosition(session(), at(250))).toBeNull();
    expect(roomPosition(session({ startedAtMs: null }), at(1))).toBeNull();
    expect(roomPosition(session({ songs: [] }), at(1))).toBeNull();
  });

  it('treats a clock slightly behind the server as the very start', () => {
    expect(roomPosition(session(), at(-2))).toEqual({ index: 0, positionSec: 0 });
  });
});

describe('currentSession', () => {
  it('drops played songs and keeps the running song where it is', () => {
    const now = at(120);
    const cur = currentSession(session(), now);
    expect(ids(cur)).toEqual(['b', 'c']);
    expect(roomPosition(cur, now)).toEqual({ index: 0, positionSec: 20 });
  });

  it('leaves songs that are lined up in a room that is not started', () => {
    const s = session({ startedAtMs: null });
    expect(currentSession(s, at(999))).toEqual(s);
  });

  it('is an empty room after the queue has run out', () => {
    expect(currentSession(session({ closing: true }), at(500))).toEqual({
      songs: [],
      startedAtMs: null,
      closing: false,
    });
  });
});

describe('the creator changing the music', () => {
  it('starts the lined-up songs from the beginning', () => {
    const s = startSession(session({ startedAtMs: null }), T);
    expect(isLive(s, at(1))).toBe(true);
    expect(roomPosition(s, T)).toEqual({ index: 0, positionSec: 0 });
  });

  it('skips to the next song at once', () => {
    const now = at(30);
    const s = skipSong(session(), now);
    expect(ids(s)).toEqual(['b', 'c']);
    expect(roomPosition(s, now)).toEqual({ index: 0, positionSec: 0 });
  });

  it('closes the room when the last song is skipped', () => {
    const s = skipSong(session({ songs: [song('a')] }), at(30));
    expect(s).toEqual({ songs: [], startedAtMs: null, closing: false });
  });

  it('stopping keeps only the current song, playing on to its end', () => {
    const now = at(120);
    const s = stopSession(session(), now);
    expect(ids(s)).toEqual(['b']);
    expect(s.closing).toBe(true);
    expect(roomPosition(s, now)).toEqual({ index: 0, positionSec: 20 });
    expect(isLive(s, at(149))).toBe(true);
    expect(isLive(s, at(151))).toBe(false);
  });

  it('restarting a stopped room carries on with the same song and the ones that were waiting', () => {
    const stopped = stopSession(session(), at(20));
    const s = reopenSession(stopped, [song('b', 50), song('c')], at(60));
    expect(ids(s)).toEqual(['a', 'b', 'c']);
    expect(s.closing).toBe(false);
    expect(roomPosition(s, at(60))).toEqual({ index: 0, positionSec: 60 });
  });

  it("can't restart once the last song has ended", () => {
    const stopped = stopSession(session(), at(20));
    expect(() => reopenSession(stopped, [], at(101))).toThrow(/ended/);
  });

  it('adds songs at the end without moving the current one, skipping ones already waiting', () => {
    const now = at(120);
    const s = addSongs(session(), [song('c'), song('d'), song('a'), song('d')], now);
    // "a" was already played, so it may come round again.
    expect(ids(s)).toEqual(['b', 'c', 'd', 'a']);
    expect(roomPosition(s, now)).toEqual({ index: 0, positionSec: 20 });
  });

  it('refuses more than 100 songs', () => {
    const many = Array.from({ length: 101 }, (_, i) => song(`s${i}`));
    expect(() => addSongs(session({ songs: [], startedAtMs: null }), many, T)).toThrow(/100/);
  });

  it('reorders and removes only songs that have not started', () => {
    const now = at(10);
    expect(ids(moveUpcoming(session(), 'c', 'b', now))).toEqual(['a', 'c', 'b']);
    expect(ids(moveUpcoming(session(), 'c', 'a', now))).toEqual(['a', 'b', 'c']);
    expect(ids(removeUpcoming(session(), 'b', now))).toEqual(['a', 'c']);
    expect(ids(removeUpcoming(session(), 'a', now))).toEqual(['a', 'b', 'c']);
  });

  it('can reorder and remove any song before the room is started', () => {
    const s = session({ startedAtMs: null });
    expect(ids(moveUpcoming(s, 'c', 'a', T))).toEqual(['c', 'a', 'b']);
    expect(ids(removeUpcoming(s, 'a', T))).toEqual(['b', 'c']);
  });
});
