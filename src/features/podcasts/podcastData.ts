import type { DocumentData, Timestamp } from 'firebase/firestore';
import type { DeletedEpisode, Episode, Podcast, PodcastProgress } from '@/types/podcast';
import type { SongOwner } from '@/types/song';

/** These match `firestore.rules`. */
export const MAX_TITLE = 100;
export const MAX_DESCRIPTION = 500;
export const MAX_EPISODES = 100;
export const MAX_EPISODE_TITLE = 200;
export const MAX_EPISODE_DESCRIPTION = 300;

const millis = (value: unknown): number => {
  const time = value as Partial<Timestamp> | null | undefined;
  return typeof time?.toMillis === 'function' ? time.toMillis() : 0;
};

/** The rules can't look inside the list of episodes, so only Cloudinary addresses are accepted here. */
const audioUrl = (value: unknown): string =>
  typeof value === 'string' && value.startsWith('https://res.cloudinary.com/') ? value : '';

function toEpisode(data: DocumentData): Episode {
  return {
    id: String(data.id),
    title: data.title ?? '',
    description: data.description ?? null,
    durationSec: typeof data.durationSec === 'number' ? data.durationSec : 0,
    cloudinaryPublicId: data.cloudinaryPublicId ?? '',
    audioUrl: audioUrl(data.audioUrl),
    format: data.format ?? '',
    bytes: data.bytes ?? 0,
    wave: typeof data.wave === 'string' ? data.wave : null,
  };
}

const list = (value: unknown): DocumentData[] =>
  Array.isArray(value) ? value.filter((e) => e && typeof e.id === 'string') : [];

const shared = (id: string, data: DocumentData) => ({
  id,
  kind: data.kind === 'single' ? ('single' as const) : ('series' as const),
  title: data.title ?? '',
  description: data.description ?? null,
  coverPublicId: data.coverPublicId ?? null,
  coverUrl: data.coverUrl ?? null,
  episodes: list(data.episodes).map(toEpisode),
  createdAt: data.createdAt ?? null,
});

/** `users/{uid}/podcasts/{id}` */
export function toPodcast(id: string, data: DocumentData): Podcast {
  return {
    ...shared(id, data),
    deletedEpisodes: list(data.deletedEpisodes).map((e): DeletedEpisode => {
      return { ...toEpisode(e), index: typeof e.index === 'number' ? e.index : 0 };
    }),
    isPublic: data.isPublic === true,
    deleted: data.deleted === true,
    owner: null,
    addedAtMs: millis(data.createdAt),
  };
}

/** `publicPodcasts/{id}` */
export function toPublicPodcast(id: string, data: DocumentData): Podcast {
  return {
    ...shared(id, data),
    deletedEpisodes: [],
    isPublic: true,
    deleted: false,
    owner: { uid: data.ownerUid, name: data.ownerName || 'A friend' },
    addedAtMs: millis(data.sharedAt),
  };
}

/** What a podcast and its public copy have in common. The rules refuse a copy that differs in these. */
export function contentFields(podcast: PodcastContent) {
  return {
    kind: podcast.kind,
    title: podcast.title,
    description: podcast.description,
    coverPublicId: podcast.coverPublicId,
    coverUrl: podcast.coverUrl,
    episodes: podcast.episodes,
  };
}

export type PodcastContent = Pick<
  Podcast,
  'kind' | 'title' | 'description' | 'coverPublicId' | 'coverUrl' | 'episodes'
>;

export const publicFields = (podcast: PodcastContent, owner: SongOwner) => ({
  ownerUid: owner.uid,
  ownerName: owner.name,
  ...contentFields(podcast),
});

export function toProgress(data: DocumentData): PodcastProgress {
  const episodes: PodcastProgress['episodes'] = {};
  for (const [id, e] of Object.entries((data.episodes ?? {}) as Record<string, DocumentData>)) {
    episodes[id] = {
      positionSec: typeof e?.positionSec === 'number' ? e.positionSec : 0,
      done: e?.done === true,
    };
  }
  return {
    lastEpisodeId: typeof data.lastEpisodeId === 'string' ? data.lastEpisodeId : null,
    episodes,
    updatedAtMs: millis(data.updatedAt),
  };
}
