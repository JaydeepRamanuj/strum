import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FRAME_SEC, mp3File } from '@/test/mp3Fixtures';
import { Mp3Index } from './mp3Frames';
import { MseStream, type StreamEvent } from './mseStream';
import type { Track } from './trackData';

type Range = [number, number];

/** A SourceBuffer in "sequence" mode that times MP3 frames like the browser does. */
class FakeSourceBuffer extends EventTarget {
  updating = false;
  timestampOffset = 0;
  ranges: Range[] = [];
  appends: Array<{ offset: number; frames: number }> = [];
  removes: Range[] = [];
  quotaErrors = 0;

  get buffered() {
    const r = this.ranges;
    return { length: r.length, start: (i: number) => r[i][0], end: (i: number) => r[i][1] };
  }

  end(): number {
    return this.ranges.length ? this.ranges[this.ranges.length - 1][1] : 0;
  }

  appendBuffer(data: Uint8Array): void {
    if (this.updating) throw new DOMException('busy', 'InvalidStateError');
    if (this.quotaErrors > 0) {
      this.quotaErrors--;
      throw new DOMException('full', 'QuotaExceededError');
    }
    const index = new Mp3Index();
    index.feed(data, data.length);
    const start = this.timestampOffset;
    const end = start + index.frameCount * FRAME_SEC;
    this.appends.push({ offset: start, frames: index.frameCount });
    this.ranges = merge([...this.ranges, [start, end]]);
    this.timestampOffset = end;
    this.finishLater();
  }

  remove(start: number, end: number): void {
    this.removes.push([start, end]);
    this.ranges = this.ranges.flatMap(([s, e]): Range[] => {
      const kept: Range[] = [];
      if (s < start) kept.push([s, Math.min(e, start)]);
      if (e > end) kept.push([Math.max(s, end), e]);
      return kept;
    });
    this.finishLater();
  }

  abort(): void {}

  private finishLater(): void {
    this.updating = true;
    queueMicrotask(() => {
      this.updating = false;
      this.dispatchEvent(new Event('updateend'));
    });
  }
}

function merge(ranges: Range[]): Range[] {
  const sorted = [...ranges].sort((a, b) => a[0] - b[0]);
  const out: Range[] = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && r[0] <= last[1] + 1e-6) last[1] = Math.max(last[1], r[1]);
    else out.push([...r]);
  }
  return out;
}

const sources: FakeMediaSource[] = [];

class FakeMediaSource extends EventTarget {
  static isTypeSupported = () => true;
  readyState = 'closed';
  duration = Number.NaN;
  sb = new FakeSourceBuffer();

  constructor() {
    super();
    sources.push(this);
  }

  addSourceBuffer(): FakeSourceBuffer {
    return this.sb;
  }

  open(): void {
    this.readyState = 'open';
    this.dispatchEvent(new Event('sourceopen'));
  }
}

const files = new Map<string, Uint8Array>();
const url = (id: string) => `https://stream/${id}.mp3`;
const track = (id: string): Track => ({ id, url: url(id), mp3: true });
const fetchMock = vi.fn((u: string) => {
  const bytes = files.get(u);
  if (bytes === undefined) return Promise.reject(new TypeError('offline'));
  return Promise.resolve(new Response(bytes.slice()));
});

beforeEach(() => {
  files.clear();
  sources.length = 0;
  fetchMock.mockClear();
  vi.stubGlobal('MediaSource', FakeMediaSource);
  vi.stubGlobal('fetch', fetchMock);
  URL.createObjectURL = vi.fn(() => 'blob:media-source');
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** A stream playing song "a" (`frames` long), with the source open. */
function setup(frames: number, startAt = 0) {
  files.set(url('a'), mp3File(frames));
  const el = { currentTime: 0, paused: false, readyState: 4, src: '' } as HTMLAudioElement;
  const events: StreamEvent[] = [];
  const stream = new MseStream(el, track('a'), startAt, (e) => events.push(e));
  const source = sources[sources.length - 1];
  source.open();
  return { el, events, stream, sb: source.sb };
}

const near = (expected: number) => expect.closeTo(expected, 5);

describe('MseStream', () => {
  it('appends the next song straight after the current one', async () => {
    const { sb, stream } = setup(100);
    files.set(url('b'), mp3File(100));
    stream.setNext(track('b'));
    await vi.waitFor(() => expect(sb.end()).toBeCloseTo(200 * FRAME_SEC));
    expect(sb.appends.map((a) => a.offset)).toEqual([0, near(100 * FRAME_SEC)]);
    expect(sb.ranges).toHaveLength(1);
  });

  it('moves into the next song when playback crosses into it', async () => {
    const { el, events, sb, stream } = setup(100);
    files.set(url('b'), mp3File(100));
    stream.setNext(track('b'));
    await vi.waitFor(() => expect(sb.end()).toBeCloseTo(200 * FRAME_SEC));

    el.currentTime = 100 * FRAME_SEC + 0.5;
    stream.check(false);
    expect(events).toEqual([{ type: 'advanced', id: 'b' }]);
    expect(stream.position()).toBeCloseTo(0.5);
    expect(stream.duration()).toBeCloseTo(100 * FRAME_SEC);
  });

  it('reports the end when the song is over and nothing is next', async () => {
    const { el, events, sb, stream } = setup(100);
    await vi.waitFor(() => expect(sb.end()).toBeCloseTo(100 * FRAME_SEC));
    el.currentTime = 1;
    stream.check(true);
    expect(events).toEqual([]);

    el.currentTime = 100 * FRAME_SEC - 0.2;
    stream.check(true);
    stream.check(true);
    expect(events).toEqual([{ type: 'ended' }]);
  });

  it('moves into a next song that is still downloading, so it shows as loading', async () => {
    const { el, events, sb, stream } = setup(100);
    fetchMock.mockImplementationOnce(() => new Promise(() => undefined));
    stream.setNext(track('b'));
    await vi.waitFor(() => expect(sb.end()).toBeCloseTo(100 * FRAME_SEC));
    el.currentTime = 100 * FRAME_SEC - 0.2;
    stream.check(true);
    expect(events).toEqual([{ type: 'advanced', id: 'b' }]);
  });

  it('claims a finite length, so seeks past the buffered audio are allowed', () => {
    setup(100);
    expect(Number.isFinite(sources[0].duration)).toBe(true);
  });

  it('starts at the requested position', async () => {
    const { sb } = setup(3000, 30);
    await vi.waitFor(() => expect(sb.appends.length).toBeGreaterThan(0));
    expect(sb.appends[0].offset).toBeLessThanOrEqual(30);
    expect(sb.appends[0].offset).toBeGreaterThan(30 - FRAME_SEC);
  });

  it('keeps only about a minute ahead', async () => {
    const { sb } = setup(3000); // ~78 s
    await vi.waitFor(() => expect(sb.end()).toBeGreaterThan(60));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(sb.end()).toBeLessThan(70);
  });

  it('appends again from the right frame after a seek outside the buffer', async () => {
    const { el, sb, stream } = setup(3000);
    await vi.waitFor(() => expect(sb.end()).toBeGreaterThan(60));
    stream.seek(75);
    expect(el.currentTime).toBe(75);
    await vi.waitFor(() => expect(sb.end()).toBeCloseTo(3000 * FRAME_SEC));
    const cut = Math.floor(75 / FRAME_SEC) * FRAME_SEC;
    expect(sb.removes).toContainEqual([near(cut), Number.POSITIVE_INFINITY]);
    expect(sb.appends.some((a) => Math.abs(a.offset - cut) < 1e-6)).toBe(true);
  });

  it('seeks within the buffer without appending again', async () => {
    const { el, sb, stream } = setup(100);
    await vi.waitFor(() => expect(sb.end()).toBeCloseTo(100 * FRAME_SEC));
    const appends = sb.appends.length;
    stream.seek(1);
    expect(el.currentTime).toBe(1);
    expect(sb.removes).toEqual([]);
    expect(sb.appends.length).toBe(appends);
  });

  it('removes audio played long ago', async () => {
    const { el, sb, stream } = setup(3000);
    await vi.waitFor(() => expect(sb.end()).toBeGreaterThan(60));
    el.currentTime = 40;
    stream.check(false);
    await vi.waitFor(() => expect(sb.removes).toContainEqual([0, 30]));
  });

  it('keeps going after the buffer is full', async () => {
    const { el, events, sb, stream } = setup(3000);
    sb.quotaErrors = 1;
    stream.check(false);
    await vi.waitFor(() => expect(sb.appends.length).toBeGreaterThan(0));
    el.currentTime = 1;
    stream.check(false);
    await vi.waitFor(() => expect(sb.end()).toBeGreaterThan(20));
    expect(events).toEqual([]);
  });

  it('reports a network error when the song cannot be downloaded', async () => {
    const events: StreamEvent[] = [];
    const el = { currentTime: 0, paused: false, readyState: 0, src: '' } as HTMLAudioElement;
    new MseStream(el, track('missing'), 0, (e) => events.push(e));
    sources[sources.length - 1].open();
    await vi.waitFor(() => expect(events).toEqual([{ type: 'error', code: 2 }]));
  });

  it('repeats a song from the bytes it already has', async () => {
    const { sb, stream } = setup(100);
    expect(stream.setNext(track('a'))).toBe(false);
    await vi.waitFor(() => expect(sb.end()).toBeCloseTo(200 * FRAME_SEC));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('takes an appended next song back out when it is no longer next', async () => {
    const { sb, stream } = setup(100);
    files.set(url('b'), mp3File(100));
    stream.setNext(track('b'));
    await vi.waitFor(() => expect(sb.end()).toBeCloseTo(200 * FRAME_SEC));
    stream.setNext(null);
    await vi.waitFor(() => expect(sb.end()).toBeCloseTo(100 * FRAME_SEC));
  });

  it('tries a failed next song again only after a while', async () => {
    const { stream } = setup(100);
    stream.setNext(track('b')); // not on the server: fails
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await new Promise((resolve) => setTimeout(resolve, 0));
    stream.setNext(track('b'));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
