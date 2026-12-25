import { describe, expect, it } from 'vitest';
import type { Song } from '@/types/song';
import { resolveTrending, sumTrendingDays, trendingDayIds } from './trending';

const song = (id: string, title = id) => ({ id, title }) as Song;

describe('trendingDayIds', () => {
  it('lists the last 7 UTC days, today first, without zero padding', () => {
    expect(trendingDayIds(Date.UTC(2027, 0, 3, 23, 59))).toEqual([
      '2027-1-3',
      '2027-1-2',
      '2027-1-1',
      '2026-12-31',
      '2026-12-30',
      '2026-12-29',
      '2026-12-28',
    ]);
  });
});

describe('sumTrendingDays', () => {
  it('adds up each song and remembers the latest day it was played', () => {
    const plays = sumTrendingDays([{ a: 2 }, null, { a: 3, b: 1 }]);
    expect(plays).toEqual([
      { songId: 'a', count: 5, daysAgo: 0 },
      { songId: 'b', count: 1, daysAgo: 2 },
    ]);
  });

  it('ignores broken counts', () => {
    expect(
      sumTrendingDays([{ a: 'x', b: 0, c: NaN } as unknown as Record<string, number>]),
    ).toEqual([]);
  });
});

describe('resolveTrending', () => {
  it('orders by plays, then most recent day, then title', () => {
    const top = resolveTrending(
      [
        { songId: 'old', count: 3, daysAgo: 4 },
        { songId: 'z', count: 3, daysAgo: 0 },
        { songId: 'b', count: 3, daysAgo: 0 },
        { songId: 'most', count: 9, daysAgo: 6 },
      ],
      [song('old'), song('z', 'Zebra'), song('b', 'Bee'), song('most')],
    );
    expect(top.map((t) => t.song.id)).toEqual(['most', 'b', 'z', 'old']);
  });

  it('shows 20 songs, filled from what is left after songs that are no longer public', () => {
    const plays = Array.from({ length: 30 }, (_, i) => ({
      songId: `s${i}`,
      count: 100 - i,
      daysAgo: 0,
    }));
    const top = resolveTrending(
      plays,
      plays.slice(3).map((p) => song(p.songId)),
    );
    expect(top).toHaveLength(20);
    expect(top[0].song.id).toBe('s3');
  });
});
