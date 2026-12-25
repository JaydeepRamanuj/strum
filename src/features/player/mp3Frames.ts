/**
 * Just enough of the MP3 format (MPEG audio layer III) to cut a file at frame boundaries and to
 * know what time each frame starts at. The continuous stream (mseStream.ts) needs both: appends
 * must start on a frame, and a seek must find the frame for a position.
 */

import { frameLoudness } from './mp3Loudness';

export interface FrameHeader {
  /** Bytes in the frame, header included. */
  length: number;
  /** Samples per channel the frame decodes to. */
  samples: number;
  sampleRate: number;
}

const BITRATES_V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const BITRATES_V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
/** By version bits: 0 = MPEG 2.5, 2 = MPEG 2, 3 = MPEG 1 (1 is reserved). */
const SAMPLE_RATES: Record<number, number[]> = {
  0: [11025, 12000, 8000],
  2: [22050, 24000, 16000],
  3: [44100, 48000, 32000],
};

/** Reads the layer III frame header at `i`, or null if there isn't a valid one there. */
export function readFrameHeader(b: Uint8Array, i: number, end = b.length): FrameHeader | null {
  if (i + 4 > end) return null;
  if (b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) return null;
  const version = (b[i + 1] >> 3) & 3;
  const layer = (b[i + 1] >> 1) & 3;
  if (version === 1 || layer !== 1) return null;
  const bitrateIndex = b[i + 2] >> 4;
  const rateIndex = (b[i + 2] >> 2) & 3;
  if (bitrateIndex === 0 || bitrateIndex === 15 || rateIndex === 3) return null;
  const v1 = version === 3;
  const bitrate = (v1 ? BITRATES_V1 : BITRATES_V2)[bitrateIndex] * 1000;
  const sampleRate = SAMPLE_RATES[version][rateIndex];
  const samples = v1 ? 1152 : 576;
  const padding = (b[i + 2] >> 1) & 1;
  const length = Math.floor(((samples / 8) * bitrate) / sampleRate) + padding;
  return { length, samples, sampleRate };
}

/** Size of an ID3v2 tag starting at `i` (0 if there is none), or null if more bytes are needed. */
export function id3Size(b: Uint8Array, i: number, end = b.length): number | null {
  if (end - i < 3) return null;
  if (b[i] !== 0x49 || b[i + 1] !== 0x44 || b[i + 2] !== 0x33) return 0; // "ID3"
  if (end - i < 10) return null;
  const size =
    ((b[i + 6] & 0x7f) << 21) |
    ((b[i + 7] & 0x7f) << 14) |
    ((b[i + 8] & 0x7f) << 7) |
    (b[i + 9] & 0x7f);
  const footer = b[i + 5] & 0x10 ? 10 : 0;
  return 10 + size + footer;
}

const matches = (b: Uint8Array, at: number, text: string) =>
  at + text.length <= b.length && [...text].every((ch, k) => b[at + k] === ch.charCodeAt(0));

/**
 * The first frame of most files is a Xing/Info (or VBRI) header: silence that only carries
 * metadata. It is left out of the stream so the frame times here match what the browser plays.
 */
export function isInfoFrame(b: Uint8Array, i: number): boolean {
  const v1 = ((b[i + 1] >> 3) & 3) === 3;
  const mono = b[i + 3] >> 6 === 3;
  const sideInfo = v1 ? (mono ? 17 : 32) : mono ? 9 : 17;
  const at = i + 4 + sideInfo;
  return matches(b, at, 'Xing') || matches(b, at, 'Info') || matches(b, i + 36, 'VBRI');
}

/** Garbage longer than this between frames means the file isn't an MP3 we can stream. */
const MAX_RESYNC_BYTES = 64 * 1024;

/**
 * Indexes the audio frames of an MP3 as its bytes arrive. Frame `n` occupies bytes
 * `[frameStart(n), frameEnd(n))` and starts at `timeOf(n)` seconds into the song.
 */
export class Mp3Index {
  private starts: number[] = [];
  private ends: number[] = [];
  /** Relative loudness of each frame, for the waveform. */
  readonly loudness: number[] = [];
  /** Next byte to look at. */
  private pos = 0;
  private headerSkipped = false;
  private firstFrameChecked = false;
  private garbage = 0;
  private frameSec = 0;
  /** The bytes aren't an MP3 this can index. */
  bad = false;
  /** All bytes have been seen. */
  done = false;

  get frameCount(): number {
    return this.starts.length;
  }

  /** Length of the indexed audio in seconds. */
  get duration(): number {
    return this.starts.length * this.frameSec;
  }

  frameStart(n: number): number {
    return this.starts[n];
  }

  frameEnd(n: number): number {
    return this.ends[n];
  }

  timeOf(n: number): number {
    return n * this.frameSec;
  }

  /** The frame playing at `sec` (clamped to the indexed frames). */
  frameAt(sec: number): number {
    if (this.frameSec <= 0 || this.starts.length === 0) return 0;
    const n = Math.floor(Math.max(0, sec) / this.frameSec + 1e-6);
    return Math.min(n, this.starts.length - 1);
  }

  /** Whether the index reaches `sec` (or all of the file is indexed). */
  covers(sec: number): boolean {
    return this.done || (this.frameSec > 0 && this.duration > sec);
  }

  /** Indexes the frames that are complete within `b[0..length)`. */
  feed(b: Uint8Array, length: number): void {
    if (this.bad) return;
    if (!this.headerSkipped) {
      const tag = id3Size(b, 0, length);
      if (tag === null) return;
      this.pos = tag;
      this.headerSkipped = true;
    }
    while (this.pos < length) {
      const header = readFrameHeader(b, this.pos, length);
      if (!header) {
        if (this.pos + 4 > length) return; // the header isn't all here yet
        this.pos++;
        if (++this.garbage > MAX_RESYNC_BYTES) {
          this.bad = true;
          return;
        }
        continue;
      }
      const end = this.pos + header.length;
      if (end > length) return; // wait for the rest of the frame
      // A sync word inside garbage can look like a header: only trust one that another follows.
      if (this.garbage > 0 && end + 4 <= length && !readFrameHeader(b, end, length)) {
        this.pos++;
        this.garbage++;
        continue;
      }
      this.garbage = 0;
      if (!this.firstFrameChecked) {
        this.firstFrameChecked = true;
        if (isInfoFrame(b, this.pos)) {
          this.pos = end;
          continue;
        }
      }
      if (this.frameSec === 0) this.frameSec = header.samples / header.sampleRate;
      this.starts.push(this.pos);
      this.loudness.push(frameLoudness(b, this.pos));
      this.ends.push(end);
      this.pos = end;
    }
  }

  /** Marks the file as complete; a file with no frames is bad. */
  finish(): void {
    this.done = true;
    if (this.starts.length === 0) this.bad = true;
  }
}
