import { beforeEach, describe, expect, it } from 'vitest';
import { frame } from '@/test/mp3Fixtures';
import { frameLoudness } from './mp3Loudness';
import { decodeWave, encodeWave, toBars, WAVE_BARS } from './waveform';
import { hasWave, saveWave, useWaveformStore } from './waveformStore';

/** Writes `value` into `count` bits starting at `bit`. */
function setBits(b: Uint8Array, bit: number, count: number, value: number) {
  for (let i = 0; i < count; i++) {
    const at = bit + i;
    const on = (value >> (count - 1 - i)) & 1;
    b[at >> 3] = (b[at >> 3] & ~(1 << (7 - (at & 7)))) | (on << (7 - (at & 7)));
  }
}

/** A 44.1 kHz stereo frame whose four granule/channel blocks all have this global gain. */
function frameWithGain(gain: number): Uint8Array {
  const b = frame();
  b[3] = 0; // stereo
  const first = 4 * 8 + 9 + 3 + 8;
  for (let k = 0; k < 4; k++) {
    setBits(b, first + k * 59, 12, 500);
    setBits(b, first + k * 59 + 21, 8, gain);
  }
  return b;
}

describe('frameLoudness', () => {
  it('doubles for every four steps of gain', () => {
    expect(frameLoudness(frameWithGain(210), 0)).toBeCloseTo(1);
    expect(frameLoudness(frameWithGain(214), 0)).toBeCloseTo(2);
    expect(frameLoudness(frameWithGain(202), 0)).toBeCloseTo(0.25);
  });

  it('is zero for a frame without audio data', () => {
    const silent = frameWithGain(210);
    for (let k = 0; k < 4; k++) setBits(silent, 4 * 8 + 9 + 3 + 8 + k * 59, 12, 0);
    expect(frameLoudness(silent, 0)).toBe(0);
  });
});

describe('waveform', () => {
  const quietThenLoud = Array.from({ length: 3400 }, (_, i) => (i < 1700 ? 0.2 : 1));

  it('keeps the shape of a song', () => {
    const bars = decodeWave(encodeWave(quietThenLoud)!);
    expect(bars).toHaveLength(WAVE_BARS);
    expect(bars[10]).toBeCloseTo(0.2, 1);
    expect(bars[160]).toBeCloseTo(1, 1);
  });

  it("isn't flattened by one odd peak", () => {
    const spiky = quietThenLoud.map((v, i) => (i === 2000 ? 500 : v));
    expect(decodeWave(encodeWave(spiky)!)[160]).toBeCloseTo(1, 1);
  });

  it('has no waveform for silence or a few frames', () => {
    expect(encodeWave(new Array(2000).fill(0))).toBeNull();
    expect(encodeWave([1, 1, 1])).toBeNull();
  });

  it('averages bars down', () => {
    expect(toBars([1, 3, 5, 7], 2)).toEqual([2, 6]);
  });
});

describe('waveform store', () => {
  beforeEach(() => {
    localStorage.clear();
    useWaveformStore.setState({ waves: {} });
  });

  it('remembers waveforms on this device and drops the oldest', () => {
    const loudness = Array.from({ length: 400 }, (_, i) => i);
    for (let i = 0; i < 401; i++) saveWave(`s${i}`, loudness);
    expect(hasWave('s0')).toBe(false);
    expect(hasWave('s400')).toBe(true);
    expect(Object.keys(JSON.parse(localStorage.getItem('strum.waves')!) as object)).toHaveLength(
      400,
    );
  });
});
