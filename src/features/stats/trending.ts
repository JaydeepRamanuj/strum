/** Trending covers this many days, today included. */
export const TRENDING_DAYS = 7;

/** The Trending page shows this many songs. */
export const TRENDING_COUNT = 20;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Plays per song id on one day (`trendingDays/{day}.counts`). */
export type DayCounts = Record<string, number>;

export interface TrendingPlays {
  songId: string;
  count: number;
  /** Days since the song was last played: 0 = today. */
  daysAgo: number;
}

export interface TrendingSong<T> {
  song: T;
  count: number;
}

/** Document id of a UTC day, e.g. `2026-1-5`. Must match `dayId` in `firestore.rules`. */
export function trendingDayId(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}-${d.getUTCDate()}`;
}

/** The days Trending covers, today first. */
export function trendingDayIds(nowMs: number): string[] {
  return Array.from({ length: TRENDING_DAYS }, (_, i) => trendingDayId(nowMs - i * DAY_MS));
}

/** Adds up each song's plays. `days` is today first; null is a day nobody played anything. */
export function sumTrendingDays(days: (DayCounts | null)[]): TrendingPlays[] {
  const bySong = new Map<string, TrendingPlays>();
  days.forEach((counts, daysAgo) => {
    for (const [songId, count] of Object.entries(counts ?? {})) {
      if (typeof count !== 'number' || !(count > 0)) continue;
      const seen = bySong.get(songId);
      if (seen) seen.count += count;
      else bySong.set(songId, { songId, count, daysAgo });
    }
  });
  return [...bySong.values()];
}

/**
 * The most played songs that are still public. On a tie, the one played on the more recent day
 * comes first, then by title.
 */
export function resolveTrending<T extends { id: string; title: string }>(
  plays: TrendingPlays[],
  publicSongs: T[],
  limit: number = TRENDING_COUNT,
): TrendingSong<T>[] {
  const byId = new Map(publicSongs.map((s) => [s.id, s]));
  return plays
    .flatMap(({ songId, count, daysAgo }) => {
      const song = byId.get(songId);
      return song ? [{ song, count, daysAgo }] : [];
    })
    .sort(
      (a, b) =>
        b.count - a.count || a.daysAgo - b.daysAgo || a.song.title.localeCompare(b.song.title),
    )
    .slice(0, limit)
    .map(({ song, count }) => ({ song, count }));
}
