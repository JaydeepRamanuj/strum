import type { Timestamp } from 'firebase/firestore';
import type { PodcastKind } from './podcast';

/** `users/{uid}/songs/{songId}` (see docs/README.md → Data model). */
export interface Song {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  durationSec: number;
  cloudinaryPublicId: string;
  audioUrl: string;
  format: string;
  bytes: number;
  coverPublicId: string | null;
  coverUrl: string | null;
  searchKeywords: string[];
  deleted: boolean;
  /** Shared in Discover (mirrored to `publicSongs/{songId}`). */
  isPublic: boolean;
  /**
   * The `publicKeys/{dupKey}` claim this song holds while it is public (see `songDupKey`);
   * null when private. Copied to `publicSongs`.
   */
  dupKey: string | null;
  /**
   * Set only on songs read from `publicSongs` (Discover). Absent on the signed-in user's own
   * library songs, which are always theirs.
   */
  owner?: SongOwner;
  /** Set only on podcast episodes in the player's queue (features/podcasts/episodeSongs.ts). */
  podcast?: SongPodcast;
  /** Null only for a just-written doc whose server timestamp hasn't resolved yet. */
  createdAt: Timestamp | null;
}

/** Who shared a public song. Only the display name is copied, never the email. */
export interface SongOwner {
  uid: string;
  name: string;
}

/** Which podcast an episode in the queue belongs to. */
export interface SongPodcast {
  id: string;
  title: string;
  kind: PodcastKind;
  /** 1 for the first part. */
  part: number;
  parts: number;
}

/** Fields the client writes when creating a song (the id, timestamps and search keywords are added by the API). */
export type NewSong = Omit<
  Song,
  'id' | 'deleted' | 'isPublic' | 'dupKey' | 'owner' | 'podcast' | 'createdAt' | 'searchKeywords'
>;
