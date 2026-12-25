import type { DeletedEpisode, Podcast } from '@/types/podcast';
import type { PodcastPatch } from './podcastApi';

/** Something in Settings → Deleted files that belongs to podcasts: a whole one, or a part. */
export type DeletedItem =
  | { kind: 'podcast'; podcast: Podcast }
  | { kind: 'episode'; podcast: Podcast; episode: DeletedEpisode };

/** Deleted podcasts, then deleted parts of podcasts that still exist. */
export function deletedItems(own: Podcast[]): DeletedItem[] {
  return [
    ...own.filter((p) => p.deleted).map((podcast): DeletedItem => ({ kind: 'podcast', podcast })),
    ...own
      .filter((p) => !p.deleted)
      .flatMap((podcast) =>
        podcast.deletedEpisodes.map((episode): DeletedItem => {
          return { kind: 'episode', podcast, episode };
        }),
      ),
  ];
}

/** Puts a part back where it was, or at the end if the series is shorter now. */
export function restoredEpisode(podcast: Podcast, deleted: DeletedEpisode): PodcastPatch {
  const { index, ...episode } = deleted;
  const episodes = [...podcast.episodes];
  episodes.splice(Math.min(index, episodes.length), 0, episode);
  return { episodes, deletedEpisodes: podcast.deletedEpisodes.filter((e) => e.id !== deleted.id) };
}

/** Cloudinary public ids of the files an item leaves behind. */
export function filesOf(item: DeletedItem): string[] {
  if (item.kind === 'episode') return [item.episode.cloudinaryPublicId];
  const { podcast } = item;
  return [
    ...[...podcast.episodes, ...podcast.deletedEpisodes].map((e) => e.cloudinaryPublicId),
    ...(podcast.coverPublicId ? [podcast.coverPublicId] : []),
  ];
}

const sum = (list: { bytes: number }[]) => list.reduce((total, e) => total + (e.bytes || 0), 0);

/** Space taken by podcasts in use, and by deleted ones that are still on Cloudinary. */
export function podcastBytes(own: Podcast[]): { used: number; waiting: number } {
  const used = sum(own.filter((p) => !p.deleted).flatMap((p) => p.episodes));
  const all = sum(own.flatMap((p) => [...p.episodes, ...p.deletedEpisodes]));
  return { used, waiting: all - used };
}
