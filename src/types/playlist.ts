import type { Timestamp } from 'firebase/firestore';
import type { SongOwner } from './song';

/** Who added a song, by song id. Only songs friends added are listed. */
export type AddedBy = Record<string, SongOwner>;

/** `users/{uid}/playlists/{playlistId}` (see docs/README.md → Data model). */
export interface Playlist {
  id: string;
  name: string;
  description: string | null;
  /** Custom cover. Null means the playlist shows a mosaic of its first songs' covers. */
  coverUrl: string | null;
  folderId: string | null;
  /** Ordered. A song appears at most once. */
  songIds: string[];
  /** Shared in Discover (mirrored to `publicPlaylists/{id}`). Every song in it is public. */
  isPublic: boolean;
  /** Friends can add songs. Only while the playlist is public. */
  collaborative: boolean;
  addedBy: AddedBy;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}
