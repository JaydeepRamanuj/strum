import { describe, expect, it } from 'vitest';
import type { Song } from '@/types/song';
import { resolveRecent } from './recentlyPlayed';

const song = (id: string) => ({ id, title: id }) as Song;
const stat = (songId: string, lastPlayedAtMs: number) => ({ songId, count: 1, lastPlayedAtMs });

describe('resolveRecent', () => {
  it('orders by last play, newest first, and drops songs that are gone', () => {
    const recent = resolveRecent(
      [stat('a', 10), stat('gone', 99), stat('b', 30)],
      ['a', 'b'].map(song),
    );
    expect(recent.map((r) => [r.song.id, r.playedAtMs])).toEqual([
      ['b', 30],
      ['a', 10],
    ]);
  });

  it('shows at most 30', () => {
    const stats = Array.from({ length: 40 }, (_, i) => stat(`s${i}`, i + 1));
    expect(
      resolveRecent(
        stats,
        stats.map((s) => song(s.songId)),
      ),
    ).toHaveLength(30);
  });
});
