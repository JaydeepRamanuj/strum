import type { Timestamp } from 'firebase/firestore';
import type { SongOwner } from './song';

/** What a room needs to play and show a song: a copy, so it can finish even if it stops being public. */
export interface RoomSong {
  id: string;
  title: string;
  artist: string;
  album: string | null;
  durationSec: number;
  cloudinaryPublicId: string;
  format: string;
  coverPublicId: string | null;
  coverUrl: string | null;
  /** Who shared the song in Discover. */
  owner: SongOwner;
  /** The listener who asked for it; null when the room's creator added it. */
  requestedBy: SongOwner | null;
}

/** The part of a room that says what is playing (docs/phase-13-rooms.md). */
export interface RoomSession {
  /** The current song first, then what comes next. Played songs are dropped on the next write. */
  songs: RoomSong[];
  /** Server time at which `songs[0]` started. Null while the room hasn't been started. */
  startedAtMs: number | null;
  /** The creator stopped the room: the current song plays to its end, then the room closes. */
  closing: boolean;
}

/** Editable details. `activeTimes` is information for friends and isn't enforced. */
export interface RoomDetails {
  name: string;
  genre: string;
  description: string | null;
  activeTimes: string;
}

/** `rooms/{ownerUid}`: one per person. */
export interface Room extends RoomDetails, RoomSession {
  id: string;
  ownerUid: string;
  ownerName: string;
  createdAt: Timestamp | null;
}

/** `rooms/{roomId}/requests/{uid}_{slot}`. */
export interface RoomRequest {
  id: string;
  uid: string;
  name: string;
  song: RoomSong;
  createdAtMs: number;
}

/** `rooms/{roomId}/listeners/{uid}`. */
export interface RoomListener {
  uid: string;
  name: string;
  seenAtMs: number;
}
