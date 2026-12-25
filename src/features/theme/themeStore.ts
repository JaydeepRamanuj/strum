import { create } from 'zustand';
import { COVER_PALETTE_ID, DANGER, DEFAULT_PALETTE, PALETTES, type Palette } from './palettes';

/**
 * Kept on this device. The whole palette is saved, not only its id, so the script in index.html can
 * paint the right colours before the app has loaded.
 */
const STORAGE_KEY = 'strum.theme';

interface ThemeState {
  /** The chosen palette's id; `cover` follows the current song. */
  paletteId: string;
  setPalette: (id: string) => void;
}

function loadSaved(): Palette | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Palette | null;
    if (!saved || typeof saved.id !== 'string') return null;
    if (saved.id === COVER_PALETTE_ID) return saved;
    // Read the colours from the list, in case the palette was changed since.
    return PALETTES.find((p) => p.id === saved.id) ?? null;
  } catch {
    return null;
  }
}

const CSS_VARS = {
  '--p-bg': 'bg',
  '--p-surface': 'surface',
  '--p-border': 'border',
  '--p-fg': 'fg',
  '--p-muted': 'muted',
  '--p-accent': 'accent',
  '--p-accent-fg': 'accentFg',
} as const satisfies Record<string, keyof Palette>;

/** Colours of a palette as inline CSS variables. Also used for the previews in Settings. */
export function paletteVars(palette: Palette): Record<string, string> {
  return Object.fromEntries([
    ...Object.entries(CSS_VARS).map(([name, key]) => [name, palette[key]]),
    ['--p-danger', DANGER[palette.mode]],
  ]) as Record<string, string>;
}

/** Paints the page with a palette and remembers it for the next start. */
export function applyPalette(palette: Palette): void {
  const { style } = document.documentElement;
  for (const [name, value] of Object.entries(paletteVars(palette))) style.setProperty(name, value);
  style.colorScheme = palette.mode;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', palette.bg);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...palette, danger: DANGER[palette.mode] }));
  } catch {
    // Storage blocked: the palette lasts until the app is closed.
  }
}

const saved = loadSaved();

export const useThemeStore = create<ThemeState>((set) => ({
  paletteId: saved?.id ?? DEFAULT_PALETTE.id,
  setPalette: (id) => {
    set({ paletteId: id });
    const palette = PALETTES.find((p) => p.id === id);
    // "From the cover" has no fixed colours: useCoverPalette paints them.
    if (palette) applyPalette(palette);
  },
}));

/** Call once before the first render. */
export function initTheme(): void {
  applyPalette(saved ?? DEFAULT_PALETTE);
}
