/**
 * One endless stream for the <audio> element: songs are appended to a single Media Source back to
 * back, so the element never stops between songs. A stopped element is what lets a phone with a
 * locked screen freeze the app (and take the lock-screen controls away).
 *
 * MP3 only. The element's timeline runs across songs: each song starts at its segment's `start`.
 */

import { TrackData, type Track } from './trackData';

export type StreamEvent =
  { type: 'advanced'; id: string } | { type: 'ended' } | { type: 'error'; code: number };

const MIME = 'audio/mpeg';
/** Audio appended ahead of the play position. Chrome caps an audio buffer at ~12 MB (~12 min). */
export const MAX_AHEAD_SEC = 60;
const MIN_AHEAD_SEC = 10;
/** Played audio older than this is removed from the buffer… */
export const KEEP_BEHIND_SEC = 30;
/** …down to this much behind the play position. */
const KEEP_AFTER_REMOVE_SEC = 10;
/** Frames per append (~5 s of audio). */
const FRAMES_PER_APPEND = 200;
/** Playing this close to a song's end counts as reaching it. */
const END_EPSILON_SEC = 0.05;
/** Waiting for data this close to a song's end means the song is over (nothing more will come). */
const END_WAIT_SEC = 0.5;
/** A next song whose download failed is tried again after this long. */
export const NEXT_RETRY_MS = 15_000;
/** Length the stream claims to have (~3 years): longer than anyone listens in one go. */
const STREAM_DURATION_SEC = 1e8;
/** MediaError code for a broken file. */
const ERR_DECODE = 3;
const ERR_NETWORK = 2;

export function mseSupported(): boolean {
  return (
    typeof MediaSource !== 'undefined' &&
    typeof MediaSource.isTypeSupported === 'function' &&
    MediaSource.isTypeSupported(MIME)
  );
}

interface Segment {
  data: TrackData;
  /** Element time of the song's 0:00. For the next song, null until the current one is all appended. */
  start: number | null;
  /** Next frame to append; null until the index reaches `from`. */
  nextFrame: number | null;
  /** Song position (s) to start appending from. */
  from: number;
  /** `timestampOffset` must be set before the next append (first append, or after a jump). */
  jump: boolean;
}

const segment = (data: TrackData, start: number | null, from = 0): Segment => ({
  data,
  start,
  nextFrame: null,
  from,
  jump: true,
});

export class MseStream {
  private readonly source = new MediaSource();
  private sb: SourceBuffer | null = null;
  private cur: Segment;
  private next: Segment | null = null;
  private maxAhead = MAX_AHEAD_SEC;
  /** Buffered audio from here on must be removed before appending again. */
  private removeFrom: number | null = null;
  private dead = false;
  private endReported = false;
  private failedNext: { id: string; at: number } | null = null;

  private readonly el: HTMLAudioElement;
  private readonly emit: (event: StreamEvent) => void;

  constructor(
    el: HTMLAudioElement,
    first: Track | TrackData,
    startAt: number,
    emit: (event: StreamEvent) => void,
  ) {
    this.el = el;
    this.emit = emit;
    const data = first instanceof TrackData ? first : this.newData(first);
    this.cur = segment(data, 0, Math.max(0, startAt));
    const url = URL.createObjectURL(this.source);
    this.source.addEventListener(
      'sourceopen',
      () => {
        URL.revokeObjectURL(url);
        this.open();
      },
      { once: true },
    );
    el.src = url;
    data.start();
  }

  /** Position in the current song. */
  position(): number {
    return Math.max(0, this.el.currentTime - (this.cur.start ?? 0));
  }

  /** Length of the current song, or 0 until it has all downloaded. */
  duration(): number {
    return this.cur.data.complete ? this.cur.data.duration : 0;
  }

  /** The song's bytes are all in memory (current or next), so it can play without a connection. */
  completeData(songId: string): TrackData | null {
    for (const seg of [this.cur, this.next]) {
      if (seg && seg.data.track.id === songId && seg.data.complete) return seg.data;
    }
    return null;
  }

  /**
   * Sets the song that follows the current one (null for none). Returns whether the stream took
   * the track's URL; if not, the caller still owns it.
   */
  setNext(track: Track | null): boolean {
    if (this.dead) return false;
    if (!track || !track.mp3) {
      this.dropNext();
      return false;
    }
    if (this.next?.data.track.id === track.id) return false;
    const failed = this.failedNext;
    if (failed?.id === track.id && Date.now() - failed.at < NEXT_RETRY_MS) return false;
    this.dropNext();
    // Repeat one: the song follows itself, from the same bytes.
    const same = track.id === this.cur.data.track.id;
    const data = same ? this.cur.data : this.newData(track);
    this.next = segment(data, null);
    data.start();
    this.pump();
    return !same;
  }

  seek(positionSec: number): void {
    if (this.dead) return;
    const cur = this.cur;
    const start = cur.start ?? 0;
    const length = cur.data.complete ? cur.data.duration : Number.POSITIVE_INFINITY;
    const pos = Math.min(Math.max(0, positionSec), length);
    const target = start + pos;
    this.endReported = false;
    if (this.isBuffered(target)) {
      this.el.currentTime = target;
      return;
    }
    // Not in the buffer: append the song again from there (its bytes are still in memory), and
    // the next song after it.
    const index = cur.data.index;
    const cut =
      index.covers(pos) && index.frameCount > 0 ? start + index.timeOf(index.frameAt(pos)) : target;
    cur.from = pos;
    cur.nextFrame = null;
    cur.jump = true;
    if (this.next) this.next = segment(this.next.data, null);
    this.requestRemove(cut);
    this.el.currentTime = target;
    this.pump();
  }

  /**
   * Looks at the play position: moves into the next song, or reports the end when there is none.
   * Call on every time update and when the element waits for data.
   */
  check(waiting: boolean): void {
    if (this.dead || this.endReported) return;
    this.pump();
    const cur = this.cur;
    if (!cur.data.complete) return;
    const t = this.el.currentTime;
    const end = (cur.start ?? 0) + cur.data.duration;
    const atEnd = t >= end - END_EPSILON_SEC || (waiting && t >= end - END_WAIT_SEC);
    const next = this.next;
    if (next && (atEnd || (next.start !== null && t >= next.start - END_EPSILON_SEC))) {
      this.advance();
      return;
    }
    if (!atEnd) return;
    this.endReported = true;
    this.emit({ type: 'ended' });
  }

  destroy(): void {
    if (this.dead) return;
    this.dead = true;
    this.cur.data.release();
    this.next?.data.release();
  }

  // ---- internals ------------------------------------------------------------------------

  private newData(track: Track): TrackData {
    const data: TrackData = new TrackData(track, () => this.onData(data));
    return data;
  }

  private open(): void {
    if (this.dead) return;
    try {
      // The stream has no end; songs keep being added. Not Infinity: the browser would treat the
      // stream as live and refuse seeks past what is buffered.
      this.source.duration = STREAM_DURATION_SEC;
      const sb = this.source.addSourceBuffer(MIME);
      sb.addEventListener('updateend', () => this.pump());
      this.sb = sb;
    } catch {
      this.fail(ERR_DECODE);
      return;
    }
    this.pump();
  }

  private onData(data: TrackData): void {
    if (this.dead) return;
    if (data.failed) {
      if (data === this.cur.data) {
        this.fail(data.index.bad ? ERR_DECODE : ERR_NETWORK);
      } else if (data === this.next?.data) {
        this.failedNext = { id: data.track.id, at: Date.now() };
        this.dropNext();
      }
      return;
    }
    this.pump();
  }

  private fail(code: number): void {
    this.destroy();
    this.emit({ type: 'error', code });
  }

  private dropNext(): void {
    const next = this.next;
    if (!next) return;
    this.next = null;
    if (next.start !== null && next.nextFrame !== null) this.requestRemove(next.start);
    if (next.data !== this.cur.data) next.data.release();
  }

  private requestRemove(from: number): void {
    this.removeFrom = Math.min(this.removeFrom ?? Number.POSITIVE_INFINITY, from);
    this.pump();
  }

  private advance(): void {
    const old = this.cur;
    const next = this.next as Segment;
    if (next.start === null) {
      next.start = (old.start ?? 0) + old.data.duration;
      next.jump = true;
    }
    this.cur = next;
    this.next = null;
    if (old.data !== next.data) old.data.release();
    this.emit({ type: 'advanced', id: next.data.track.id });
  }

  private isBuffered(t: number): boolean {
    const ranges = this.sb?.buffered;
    if (!ranges) return false;
    for (let i = 0; i < ranges.length; i++) {
      if (t >= ranges.start(i) && t < ranges.end(i) - 0.1) return true;
    }
    return false;
  }

  private fullyAppended(seg: Segment): boolean {
    return (
      seg.data.complete && seg.nextFrame !== null && seg.nextFrame >= seg.data.index.frameCount
    );
  }

  /** The segment that gets the next append: the current song, then the next one. */
  private appendTarget(): Segment | null {
    const cur = this.cur;
    if (!this.fullyAppended(cur)) return cur;
    const next = this.next;
    if (!next) return null;
    if (next.start === null) {
      next.start = (cur.start ?? 0) + cur.data.duration;
      next.jump = true;
    }
    return this.fullyAppended(next) ? null : next;
  }

  /** Does at most one buffer operation; runs again when it finishes ("updateend"). */
  pump(): void {
    const sb = this.sb;
    if (this.dead || !sb || sb.updating || this.source.readyState !== 'open') return;
    const t = this.el.currentTime;
    try {
      if (this.removeFrom !== null) {
        const from = this.removeFrom;
        this.removeFrom = null;
        sb.abort(); // the parser may hold part of an old append
        sb.remove(Math.max(0, from), Number.POSITIVE_INFINITY);
        return;
      }
      const ranges = sb.buffered;
      if (ranges.length > 0 && t - ranges.start(0) > KEEP_BEHIND_SEC) {
        sb.remove(ranges.start(0), t - KEEP_AFTER_REMOVE_SEC);
        return;
      }
      const seg = this.appendTarget();
      if (!seg || seg.start === null) return;
      const index = seg.data.index;
      if (seg.nextFrame === null) {
        if (!index.covers(seg.from) || index.frameCount === 0) return; // still downloading
        seg.nextFrame = index.frameAt(seg.from);
        seg.jump = true;
      }
      const first = seg.nextFrame;
      if (first >= index.frameCount) return; // waiting for more bytes
      const at = seg.start + index.timeOf(first);
      if (at - t > this.maxAhead) return; // enough is buffered; a later time update continues
      const last = Math.min(index.frameCount, first + FRAMES_PER_APPEND) - 1;
      if (seg.jump) {
        sb.timestampOffset = at;
        seg.jump = false;
      }
      sb.appendBuffer(seg.data.bytes.subarray(index.frameStart(first), index.frameEnd(last)));
      seg.nextFrame = last + 1;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'QuotaExceededError') {
        // Keep less ahead; played audio is removed on the next pass.
        this.maxAhead = Math.max(MIN_AHEAD_SEC, this.maxAhead / 2);
        return;
      }
      this.fail(ERR_DECODE);
    }
  }
}
