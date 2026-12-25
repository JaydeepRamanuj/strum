/**
 * Downloads one song into memory for the continuous stream and indexes its MP3 frames as the
 * bytes arrive, so playback can start before the download finishes.
 */

import { Mp3Index } from './mp3Frames';
import { saveWave } from './waveformStore';

/** A song as the audio engine sees it. */
export interface Track {
  /** Song id. */
  id: string;
  /** Stream URL, or a `blob:` URL of a downloaded copy (the engine revokes those when done). */
  url: string;
  /** The bytes are MP3, so they can be joined into one continuous stream. */
  mp3: boolean;
  /** Let the browser fetch the file as it plays instead of downloading it all (podcast episodes). */
  progressive?: boolean;
}

/** Grows like an array list; `bytes.subarray(0, length)` is what has arrived. */
class ByteBuffer {
  bytes: Uint8Array<ArrayBuffer> = new Uint8Array(0);
  length = 0;

  reserve(capacity: number): void {
    if (capacity <= this.bytes.length) return;
    const next = new Uint8Array(capacity);
    next.set(this.bytes.subarray(0, this.length));
    this.bytes = next;
  }

  append(chunk: Uint8Array): void {
    if (this.length + chunk.length > this.bytes.length) {
      this.reserve(Math.max(this.length + chunk.length, this.bytes.length * 2, 256 * 1024));
    }
    this.bytes.set(chunk, this.length);
    this.length += chunk.length;
  }
}

export function revokeIfBlob(url: string): void {
  if (url.startsWith('blob:')) URL.revokeObjectURL(url);
}

export class TrackData {
  readonly index = new Mp3Index();
  private buffer = new ByteBuffer();
  private controller = new AbortController();
  /** Every byte has arrived and been indexed. */
  complete = false;
  /** The download failed or the bytes aren't a streamable MP3. */
  failed = false;
  private started = false;
  private released = false;

  readonly track: Track;
  private readonly onChange: () => void;

  constructor(track: Track, onChange: () => void) {
    this.track = track;
    this.onChange = onChange;
  }

  get bytes(): Uint8Array<ArrayBuffer> {
    return this.buffer.bytes;
  }

  /** Song length in seconds, once complete. */
  get duration(): number {
    return this.index.duration;
  }

  start(): void {
    if (this.started) return;
    this.started = true;
    void this.download();
  }

  /** Stops the download and frees the URL. The bytes stay readable for whoever still holds this. */
  release(): void {
    if (this.released) return;
    this.released = true;
    this.controller.abort();
    revokeIfBlob(this.track.url);
  }

  private async download(): Promise<void> {
    const { signal } = this.controller;
    try {
      const local = this.track.url.startsWith('blob:');
      const res = await fetch(this.track.url, local ? { signal } : { mode: 'cors', signal });
      if (!res.ok) throw new Error(`Download failed (${res.status})`);
      const size = Number(res.headers.get('content-length'));
      if (size > 0) this.buffer.reserve(size);
      if (res.body) {
        const reader = res.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          this.add(value);
        }
      } else {
        this.add(new Uint8Array(await res.arrayBuffer()));
      }
      this.index.finish();
      if (this.index.bad) throw new Error('Not a streamable MP3');
      this.complete = true;
      saveWave(this.track.id, this.index.loudness);
    } catch {
      if (signal.aborted) return;
      this.failed = true;
    }
    if (!signal.aborted) this.onChange();
  }

  private add(chunk: Uint8Array): void {
    if (this.controller.signal.aborted) return;
    this.buffer.append(chunk);
    this.index.feed(this.buffer.bytes, this.buffer.length);
    if (this.index.bad) {
      this.controller.abort();
      this.failed = true;
    }
    this.onChange();
  }
}
