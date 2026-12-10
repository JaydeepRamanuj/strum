/**
 * Gets the next song ready while the current one plays, so the switch at the end of a song needs
 * no network. On phones with a locked screen, a silent gap there lets the OS suspend the app.
 */

import { streamUrl } from '@/config/cloudinary';
import { isDownloaded, offlineAudioUrl } from '@/features/offline/downloadsStore';
import type { Song } from '@/types/song';

/** A failed preload is tried again after this long (while the current song is still playing). */
export const PRELOAD_RETRY_MS = 15_000;

interface Slot {
  songId: string;
  /** Object URL of the whole song once it is ready; owned by the slot until taken. */
  url: string | null;
  failedAt: number | null;
  controller: AbortController;
}

/** At most one song is held in memory. */
let slot: Slot | null = null;

/**
 * Asks Cloudinary for the first bytes of a stream so it makes the 128 kbps transcode now rather
 * than at the moment the song is needed. Failures don't matter.
 */
export function warmStream(publicId: string): void {
  void fetch(streamUrl(publicId), { mode: 'cors', headers: { Range: 'bytes=0-1' } })
    .then((res) => res.body?.cancel())
    .catch(() => undefined);
}

export function dropPreload(): void {
  if (!slot) return;
  slot.controller.abort();
  if (slot.url) URL.revokeObjectURL(slot.url);
  slot = null;
}

/** Drops the preloaded song unless it is one of these. */
export function keepPreloadOnly(songIds: Array<string | undefined>): void {
  if (slot && !songIds.includes(slot.songId)) dropPreload();
}

export function preloadReady(songId: string): boolean {
  return slot?.songId === songId && slot.url !== null;
}

/**
 * Hands over the object URL for `songId` (the caller revokes it), or null if it isn't ready.
 * An unfinished download of that song is cancelled: streaming starts sooner than waiting for it.
 */
export function takePreload(songId: string): string | null {
  if (slot?.songId !== songId) return null;
  const { url } = slot;
  if (url) slot = null;
  else dropPreload();
  return url;
}

async function fetchStream(publicId: string, signal: AbortSignal): Promise<string> {
  const res = await fetch(streamUrl(publicId), { mode: 'cors', signal });
  if (!res.ok) throw new Error(`Preload failed (${res.status})`);
  return URL.createObjectURL(await res.blob());
}

/** Reads the downloaded copy, or downloads the stream, into the one preload slot. */
export function preload(song: Song): void {
  if (slot?.songId === song.id) {
    if (slot.failedAt === null || Date.now() - slot.failedAt < PRELOAD_RETRY_MS) return;
  }
  const downloaded = isDownloaded(song.id);
  if (!downloaded && !navigator.onLine) return;
  dropPreload();
  const entry: Slot = {
    songId: song.id,
    url: null,
    failedAt: null,
    controller: new AbortController(),
  };
  slot = entry;
  const request = downloaded
    ? offlineAudioUrl(song.id)
    : fetchStream(song.cloudinaryPublicId, entry.controller.signal);
  void request
    .catch(() => null)
    .then((url) => {
      if (slot !== entry) {
        if (url) URL.revokeObjectURL(url);
        return;
      }
      if (url) entry.url = url;
      else entry.failedAt = Date.now();
    });
}
