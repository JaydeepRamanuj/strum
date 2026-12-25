import type { Episode, Podcast, PodcastProgress } from '@/types/podcast';

export const episode = (id: string, over: Partial<Episode> = {}): Episode => ({
  id,
  title: `Episode ${id}`,
  description: null,
  durationSec: 1000,
  cloudinaryPublicId: `pid/${id}`,
  audioUrl: `https://res.cloudinary.com/demo/video/upload/${id}.mp3`,
  format: 'mp3',
  bytes: 1_000_000,
  wave: null,
  ...over,
});

export const series = (ids: string[], over: Partial<Podcast> = {}): Podcast => ({
  id: 'w1',
  kind: 'series',
  title: 'AI, Explained',
  description: null,
  coverPublicId: null,
  coverUrl: null,
  episodes: ids.map((id) => episode(id)),
  deletedEpisodes: [],
  isPublic: false,
  deleted: false,
  owner: null,
  createdAt: null,
  addedAtMs: 0,
  ...over,
});

/** `{ a: 'done', b: 300 }`: a is finished, b was left at 5:00. */
export const progress = (
  entries: Record<string, 'done' | number>,
  lastEpisodeId: string | null = null,
): PodcastProgress => ({
  lastEpisodeId,
  updatedAtMs: 0,
  episodes: Object.fromEntries(
    Object.entries(entries).map(([id, e]) => [
      id,
      e === 'done' ? { positionSec: 0, done: true } : { positionSec: e, done: false },
    ]),
  ),
});
