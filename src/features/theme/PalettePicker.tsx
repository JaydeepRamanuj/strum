import type { CSSProperties } from 'react';
import { usePlayerStore } from '@/features/player/playerStore';
import { paletteFromTones, tonesFromSeed } from './coverPalette';
import { COVER_PALETTE_ID, PALETTES, type Palette } from './palettes';
import { paletteVars, useThemeStore } from './themeStore';

const PREVIEW_WAVE = [3, 5, 4, 7, 9, 6, 11, 16, 13, 18, 12, 15, 9, 13, 7, 10, 5, 8, 4, 3];

/** A small picture of the app in a palette, with its name. */
function PaletteCard({
  palette,
  on,
  onPick,
}: {
  palette: Palette;
  on: boolean;
  onPick: () => void;
}) {
  return (
    <button type="button" aria-pressed={on} onClick={onPick} className="block w-full text-left">
      <span
        aria-hidden
        style={paletteVars(palette) as CSSProperties}
        className={`flex h-18.5 overflow-hidden rounded-[9px] bg-bg ring-1 ring-border ${on ? 'outline-2 outline-offset-1 outline-accent' : ''}`}
      >
        <span className="grid w-[30%] content-start gap-1.5 border-r border-border bg-surface px-[7px] py-2.5">
          <span className="h-1 rounded-sm bg-accent" />
          <span className="h-1 rounded-sm bg-muted" />
          <span className="h-1 rounded-sm bg-muted" />
        </span>
        <span className="grid flex-1 content-start gap-[5px] px-[9px] py-2.5">
          <span className="h-1.5 w-[64%] rounded-sm bg-fg" />
          <span className="h-1 w-[42%] rounded-sm bg-muted" />
          <svg viewBox="0 0 80 20" preserveAspectRatio="none" className="mt-1 h-5.5 text-accent">
            <path
              d={PREVIEW_WAVE.map((h, i) => `M${i * 4 + 2} ${10 - h / 2}v${h}`).join('')}
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        </span>
      </span>
      <span className={`mt-1.5 block text-xs ${on ? 'font-semibold' : ''}`}>{palette.name}</span>
    </button>
  );
}

/** Chooses the app's colours. The change is immediate. */
export function PalettePicker() {
  const paletteId = useThemeStore((s) => s.paletteId);
  const setPalette = useThemeStore((s) => s.setPalette);
  const songId = usePlayerStore((s) => s.queue[s.index]?.id ?? 'strum');
  const groups: [string, Palette[]][] = [
    ['Dark', PALETTES.filter((p) => p.mode === 'dark')],
    ['Light', PALETTES.filter((p) => p.mode === 'light')],
    ['Changes with the music', [paletteFromTones(tonesFromSeed(songId))]],
  ];

  return (
    <div className="space-y-4.5">
      {groups.map(([title, palettes]) => (
        <div key={title} role="group" aria-label={title}>
          <h3 className="mb-2 text-xs font-medium tracking-normal text-muted">{title}</h3>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(7.625rem,1fr))] gap-3">
            {palettes.map((palette) => (
              <li key={palette.id}>
                <PaletteCard
                  palette={palette}
                  on={palette.id === paletteId}
                  onPick={() => setPalette(palette.id)}
                />
              </li>
            ))}
          </ul>
          {palettes[0].id === COVER_PALETTE_ID && (
            <p className="mt-2 max-w-[46ch] text-xs text-muted">
              Takes its colours from the cover of the song that is playing.
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
