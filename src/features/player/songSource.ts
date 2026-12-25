import { streamIsMp3, streamUrl } from '@/config/cloudinary';
import type { Song } from '@/types/song';

/** Formats every browser can play as uploaded. Episodes in these skip Cloudinary's conversion. */
const PLAYABLE_ORIGINALS = ['mp3', 'm4a'];

/** The upload itself is played, rather than Cloudinary's copy of it. */
export const playsOriginal = (song: Song): boolean =>
  !!song.podcast &&
  !!song.audioUrl &&
  PLAYABLE_ORIGINALS.includes((song.format ?? '').toLowerCase());

/** Where a song's audio comes from, to stream it or to download it. */
export const audioUrlOf = (song: Song): string =>
  playsOriginal(song) ? song.audioUrl : streamUrl(song.cloudinaryPublicId);

/** Whether what `audioUrlOf` gives is an MP3. */
export const audioIsMp3 = (song: Song): boolean =>
  playsOriginal(song) ? song.format.toLowerCase() === 'mp3' : streamIsMp3(song.format ?? '');
