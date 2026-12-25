import { contrast, hslToHex, mixHex, rgbToHsl } from '@/lib/color';
import { hashString } from '@/lib/gradient';
import { COVER_PALETTE_ID, type Palette } from './palettes';

/** The two colours a cover is boiled down to: its overall tone and its liveliest colour. */
export interface CoverTones {
  baseHue: number;
  /** 0–1. */
  baseSaturation: number;
  accentHue: number;
  accentSaturation: number;
}

const HUE_BINS = 24;
/** Below this share of coloured pixels the cover counts as grey. */
const MIN_COLOUR = 0.02;

/** Finds the tones in RGBA pixels (as from `getImageData`). */
export function tonesFromPixels(data: ArrayLike<number>): CoverTones {
  const bins = Array.from({ length: HUE_BINS }, () => ({ area: 0, vivid: 0, s: 0, x: 0, y: 0 }));
  const pixels = Math.max(1, Math.floor(data.length / 4));
  for (let i = 0; i + 3 < data.length; i += 4) {
    const [h, s, l] = rgbToHsl([data[i], data[i + 1], data[i + 2]]);
    // Near-black and near-white pixels have a hue, but nobody sees it.
    const seen = s * (1 - Math.abs(2 * l - 1));
    const bin = bins[Math.floor((h / 360) * HUE_BINS) % HUE_BINS];
    bin.area += seen;
    bin.vivid += seen * seen;
    bin.s += s * seen;
    bin.x += Math.cos((h * Math.PI) / 180) * seen;
    bin.y += Math.sin((h * Math.PI) / 180) * seen;
  }
  const tone = (by: 'area' | 'vivid') => {
    const bin = bins.reduce((best, b) => (b[by] > best[by] ? b : best));
    if (bin.area / pixels < MIN_COLOUR) return { hue: 0, saturation: 0 };
    const hue = ((Math.atan2(bin.y, bin.x) * 180) / Math.PI + 360) % 360;
    return { hue, saturation: bin.s / bin.area };
  };
  const base = tone('area');
  const accent = tone('vivid');
  return {
    baseHue: base.hue,
    baseSaturation: base.saturation,
    accentHue: accent.hue,
    accentSaturation: accent.saturation,
  };
}

/** Tones for a song without a cover: the same hues as its drawn cover (`gradientFor`). */
export function tonesFromSeed(seed: string): CoverTones {
  const hash = hashString(seed);
  const hue = hash % 360;
  return {
    baseHue: hue,
    baseSaturation: 0.65,
    accentHue: (hue + 40 + ((hash >>> 9) % 80)) % 360,
    accentSaturation: 0.7,
  };
}

/** A dark palette in the cover's colours. Its lightness is fixed, so text stays readable. */
export function paletteFromTones(t: CoverTones): Palette {
  const base = Math.min(0.42, t.baseSaturation * 0.6);
  const bg = hslToHex(t.baseHue, base, 0.09);
  const accentSat = t.accentSaturation < 0.1 ? 0 : Math.min(0.9, Math.max(0.5, t.accentSaturation));
  // Blues and purples look darker than other hues at the same lightness: lighten until they read.
  let light = 0.72;
  let accent = hslToHex(t.accentHue, accentSat, light);
  while (light < 0.95 && contrast(accent, mixHex(bg, accent, 0.14)) < 6) {
    light += 0.02;
    accent = hslToHex(t.accentHue, accentSat, light);
  }
  return {
    id: COVER_PALETTE_ID,
    name: 'From the cover',
    mode: 'dark',
    bg,
    surface: hslToHex(t.baseHue, base, 0.125),
    border: hslToHex(t.baseHue, base * 0.8, 0.21),
    fg: '#f6f4f3',
    muted: hslToHex(t.baseHue, Math.min(0.14, base), 0.7),
    accent,
    accentFg: hslToHex(t.accentHue, Math.min(accentSat, 0.6), 0.08),
  };
}
