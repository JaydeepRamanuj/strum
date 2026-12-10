/**
 * Asks Cloudinary for the first bytes of the next song's stream when a song starts, so it makes
 * the 128 kbps transcode now rather than at the moment the song is needed. The song itself is
 * downloaded later by the audio engine (see setNext). Failures don't matter.
 */

import { streamUrl } from '@/config/cloudinary';

export function warmStream(publicId: string): void {
  void fetch(streamUrl(publicId), { mode: 'cors', headers: { Range: 'bytes=0-1' } })
    .then((res) => res.body?.cancel())
    .catch(() => undefined);
}
