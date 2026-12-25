import { describe, expect, it } from 'vitest';
import { contrast, mixHex } from '@/lib/color';
import { paletteFromTones, tonesFromPixels, tonesFromSeed } from './coverPalette';
import { DANGER, DEFAULT_PALETTE, PALETTES, type Palette } from './palettes';

/** Text has to be readable on the page, on panels and on the tinted current row. */
function expectReadable(p: Palette) {
  const row = mixHex(p.bg, p.accent, 0.1);
  for (const bg of [p.bg, p.surface, row]) {
    expect(contrast(p.fg, bg), `${p.name}: text`).toBeGreaterThanOrEqual(7);
    expect(contrast(p.muted, bg), `${p.name}: secondary text`).toBeGreaterThanOrEqual(4.5);
  }
  expect(contrast(p.accent, row), `${p.name}: accent`).toBeGreaterThanOrEqual(4.5);
  expect(contrast(p.accentFg, p.accent), `${p.name}: on accent`).toBeGreaterThanOrEqual(4.5);
  expect(contrast(DANGER[p.mode], p.surface), `${p.name}: danger`).toBeGreaterThanOrEqual(4.5);
}

describe('palettes', () => {
  it('starts with Emerald, with unique ids', () => {
    expect(DEFAULT_PALETTE.id).toBe('emerald');
    expect(new Set(PALETTES.map((p) => p.id)).size).toBe(PALETTES.length);
  });

  it.each(PALETTES.map((p) => [p.name, p] as const))('%s is readable', (_name, palette) => {
    expectReadable(palette);
  });
});

describe('palette from the cover', () => {
  const image = (...colours: [number, number, number, number][]) =>
    colours.flatMap(([r, g, b, count]) =>
      Array.from({ length: count }, () => [r, g, b, 255]).flat(),
    );

  it('takes its tone from the largest colour and its accent from the liveliest', () => {
    const t = tonesFromPixels(image([40, 70, 110, 80], [250, 120, 20, 20]));
    expect(t.baseHue).toBeGreaterThan(200);
    expect(t.baseHue).toBeLessThan(225);
    expect(t.accentHue).toBeGreaterThan(20);
    expect(t.accentHue).toBeLessThan(35);
  });

  it('stays grey for a black and white cover', () => {
    const p = paletteFromTones(tonesFromPixels(image([0, 0, 0, 50], [255, 255, 255, 50])));
    expect(p.bg.slice(1, 3)).toBe(p.bg.slice(3, 5));
    expectReadable(p);
  });

  it('is readable whatever the cover', () => {
    for (let baseHue = 0; baseHue < 360; baseHue += 30) {
      for (let accentHue = 0; accentHue < 360; accentHue += 15) {
        for (const s of [0, 0.3, 1]) {
          expectReadable(
            paletteFromTones({ baseHue, baseSaturation: s, accentHue, accentSaturation: s }),
          );
        }
      }
    }
    for (const seed of ['a', 'b', 'song-1', 'song-2'])
      expectReadable(paletteFromTones(tonesFromSeed(seed)));
  });
});
