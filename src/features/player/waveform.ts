/** Bars kept for each song. Smaller waveforms are averaged down from these. */
export const WAVE_BARS = 170;

const LEVELS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

/** Averages `values` into `count` equal parts. */
export function toBars(values: ArrayLike<number>, count: number): number[] {
  return Array.from({ length: count }, (_, i) => {
    const from = Math.floor((i * values.length) / count);
    const to = Math.max(from + 1, Math.floor(((i + 1) * values.length) / count));
    let sum = 0;
    for (let k = from; k < to; k++) sum += values[k] ?? 0;
    return sum / (to - from);
  });
}

/**
 * Turns the loudness of a song's frames into a short string, one character per bar. The loudest 5% of
 * bars all count as full height, so that one odd peak doesn't flatten the rest.
 */
export function encodeWave(loudness: ArrayLike<number>): string | null {
  if (loudness.length < WAVE_BARS) return null;
  const bars = toBars(loudness, WAVE_BARS);
  const full = [...bars].sort((a, b) => a - b)[Math.floor(WAVE_BARS * 0.95)];
  if (!(full > 0)) return null;
  return bars.map((v) => LEVELS[Math.round(Math.min(1, v / full) * (LEVELS.length - 1))]).join('');
}

/** Bar heights, 0–1. */
export function decodeWave(wave: string): number[] {
  return [...wave].map((ch) => Math.max(0, LEVELS.indexOf(ch)) / (LEVELS.length - 1));
}
