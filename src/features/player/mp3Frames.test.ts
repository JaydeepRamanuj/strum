import { describe, expect, it } from 'vitest';
import { concat, frame, FRAME_SEC, id3, mp3File } from '@/test/mp3Fixtures';
import { id3Size, Mp3Index, readFrameHeader } from './mp3Frames';

describe('readFrameHeader', () => {
  it('reads an MPEG-1 layer III header', () => {
    expect(readFrameHeader(frame(), 0)).toEqual({ length: 417, samples: 1152, sampleRate: 44100 });
    expect(readFrameHeader(frame(true), 0)?.length).toBe(418);
  });

  it('reads an MPEG-2 header', () => {
    // 64 kbps, 22.05 kHz: 72 * 64000 / 22050 = 208 bytes, 576 samples.
    const b = new Uint8Array([0xff, 0xf3, 0x80, 0x00]);
    expect(readFrameHeader(b, 0)).toEqual({ length: 208, samples: 576, sampleRate: 22050 });
  });

  it('rejects what is not a layer III header', () => {
    expect(readFrameHeader(new Uint8Array([0x49, 0x44, 0x33, 0]), 0)).toBeNull();
    expect(readFrameHeader(new Uint8Array([0xff, 0xfd, 0x90, 0]), 0)).toBeNull(); // layer II
    expect(readFrameHeader(new Uint8Array([0xff, 0xfb, 0xf0, 0]), 0)).toBeNull(); // bad bitrate
    expect(readFrameHeader(new Uint8Array([0xff, 0xfb]), 0)).toBeNull(); // too short
  });
});

describe('id3Size', () => {
  it('measures a tag, and needs ten bytes to do so', () => {
    expect(id3Size(id3(300), 0)).toBe(310);
    expect(id3Size(frame(), 0)).toBe(0);
    expect(id3Size(id3(300), 0, 6)).toBeNull();
  });
});

describe('Mp3Index', () => {
  it('skips the tag and the Info frame and indexes the audio frames', () => {
    const file = mp3File(10);
    const index = new Mp3Index();
    index.feed(file, file.length);
    index.finish();
    expect(index.bad).toBe(false);
    expect(index.frameCount).toBe(10);
    expect(index.frameStart(0)).toBe(310 + 417);
    expect(index.frameEnd(9)).toBe(file.length);
    expect(index.duration).toBeCloseTo(10 * FRAME_SEC);
  });

  it('gives the same result when the bytes arrive in pieces', () => {
    const file = mp3File(25);
    const whole = new Mp3Index();
    whole.feed(file, file.length);
    const pieces = new Mp3Index();
    for (let n = 7; n < file.length; n += 333) pieces.feed(file, n);
    pieces.feed(file, file.length);
    expect(pieces.frameCount).toBe(whole.frameCount);
    expect(pieces.frameStart(24)).toBe(whole.frameStart(24));
  });

  it('finds frames by time', () => {
    const file = mp3File(100);
    const index = new Mp3Index();
    index.feed(file, file.length);
    expect(index.frameAt(0)).toBe(0);
    expect(index.frameAt(FRAME_SEC * 10.5)).toBe(10);
    expect(index.frameAt(999)).toBe(99);
    expect(index.timeOf(10)).toBeCloseTo(10 * FRAME_SEC);
    expect(index.covers(FRAME_SEC * 50)).toBe(true);
    expect(index.covers(FRAME_SEC * 150)).toBe(false);
  });

  it('steps over junk between frames', () => {
    const junk = new Uint8Array(50).fill(0x12);
    const file = concat(frame(), frame(), junk, frame(), frame());
    const index = new Mp3Index();
    index.feed(file, file.length);
    expect(index.frameCount).toBe(4);
    expect(index.frameStart(2)).toBe(417 * 2 + 50);
  });

  it('gives up on bytes that are not an MP3', () => {
    const index = new Mp3Index();
    const noise = new Uint8Array(70 * 1024).fill(0x12);
    index.feed(noise, noise.length);
    expect(index.bad).toBe(true);

    const empty = new Mp3Index();
    empty.finish();
    expect(empty.bad).toBe(true);
  });
});
