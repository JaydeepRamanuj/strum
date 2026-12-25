import { useEffect } from 'react';
import { coverUrl } from '@/config/cloudinary';
import { usePlayerStore } from '@/features/player/playerStore';
import type { Song } from '@/types/song';
import { paletteFromTones, tonesFromPixels, tonesFromSeed, type CoverTones } from './coverPalette';
import { COVER_PALETTE_ID } from './palettes';
import { applyPalette, useThemeStore } from './themeStore';

/** Covers are read at this size: enough for their colours, and quick to go through. */
const SAMPLE_PX = 24;

async function readTones(song: Song): Promise<CoverTones> {
  if (!song.coverPublicId) return tonesFromSeed(song.id);
  const image = new Image();
  // Without this the browser won't let the page read the pixels.
  image.crossOrigin = 'anonymous';
  image.src = coverUrl(song.coverPublicId, SAMPLE_PX * 2);
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SAMPLE_PX;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return tonesFromSeed(song.id);
  context.drawImage(image, 0, 0, SAMPLE_PX, SAMPLE_PX);
  return tonesFromPixels(context.getImageData(0, 0, SAMPLE_PX, SAMPLE_PX).data);
}

/** While the "From the cover" palette is chosen, paints the app in the current song's colours. */
export function useCoverPalette(): void {
  const active = useThemeStore((s) => s.paletteId === COVER_PALETTE_ID);
  const song = usePlayerStore((s) => s.queue[s.index] ?? null);

  useEffect(() => {
    if (!active || !song) return;
    let stale = false;
    readTones(song)
      .catch(() => tonesFromSeed(song.id)) // offline, or the cover has gone
      .then((tones) => {
        if (!stale) applyPalette(paletteFromTones(tones));
      });
    return () => {
      stale = true;
    };
    // The cover decides the colours, so an edited title needn't read them again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, song?.id, song?.coverPublicId]);
}
