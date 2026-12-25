import type { Timestamp } from 'firebase/firestore';
import type { SongOwner } from './song';

/** A series has parts to hear in order; a single stands on its own. */
export type PodcastKind = 'series' | 'single';

/** One recording. Kept in a list inside its podcast's document. */
export interface Episode {
  id: string;
  title: string;
  description: string | null;
  durationSec: number;
  cloudinaryPublicId: string;
  audioUrl: string;
  format: string;
  bytes: number;
  /** Waveform read at upload (features/player/waveform.ts). Null when the file isn't an MP3. */
  wave: string | null;
}

/** A part the owner deleted, with the place it had. */
export interface DeletedEpisode extends Episode {
  index: number;
}

/** `users/{uid}/podcasts/{id}`, or a friend's `publicPodcasts/{id}` (docs/README.md → Data model). */
export interface Podcast {
  id: string;
  kind: PodcastKind;
  title: string;
  description: string | null;
  coverPublicId: string | null;
  coverUrl: string | null;
  /** In listening order. */
  episodes: Episode[];
  /** Always empty for friends' podcasts. */
  deletedEpisodes: DeletedEpisode[];
  isPublic: boolean;
  deleted: boolean;
  /** Who shared it. Null for the signed-in user's own podcasts. */
  owner: SongOwner | null;
  createdAt: Timestamp | null;
  /** When it was added (own) or shared (friends'), for sorting. */
  addedAtMs: number;
}

export interface EpisodeProgress {
  positionSec: number;
  done: boolean;
}

/** `users/{uid}/podcastProgress/{podcastId}`: how far the signed-in user is. */
export interface PodcastProgress {
  lastEpisodeId: string | null;
  episodes: Record<string, EpisodeProgress>;
  updatedAtMs: number;
}
