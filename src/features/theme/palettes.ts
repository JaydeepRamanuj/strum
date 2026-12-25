/** Colours of the whole app. `src/index.css` mixes the rest (current row, hover, …) from these. */
export interface PaletteColors {
  /** Page. */
  bg: string;
  /** Sidebar, player, fields, menus and dialogs. */
  surface: string;
  /** Hairlines. */
  border: string;
  /** Main text. */
  fg: string;
  /** Secondary text. */
  muted: string;
  /** The one signal colour. */
  accent: string;
  /** Text on the accent. */
  accentFg: string;
}

export interface Palette extends PaletteColors {
  id: string;
  name: string;
  mode: 'dark' | 'light';
}

/**
 * To add a palette, add an entry here: Settings lists it and `palettes.test.ts` checks that its text
 * is readable. Keep ids stable, because each device remembers its palette by id.
 */
export const PALETTES: Palette[] = [
  {
    id: 'emerald',
    name: 'Emerald',
    mode: 'dark',
    bg: '#15181a',
    surface: '#1c2023',
    border: '#2b3135',
    fg: '#eef1f2',
    muted: '#97a2a7',
    accent: '#35d399',
    accentFg: '#04160e',
  },
  {
    id: 'amber',
    name: 'Tape amber',
    mode: 'dark',
    bg: '#1b1814',
    surface: '#24201b',
    border: '#373128',
    fg: '#f5f0e8',
    muted: '#aba192',
    accent: '#ffb547',
    accentFg: '#201500',
  },
  {
    id: 'deepsea',
    name: 'Deep sea',
    mode: 'dark',
    bg: '#0f1a24',
    surface: '#162430',
    border: '#263847',
    fg: '#e9f1f6',
    muted: '#91a7b7',
    accent: '#5cc8f2',
    accentFg: '#03202e',
  },
  {
    id: 'cobalt',
    name: 'Cobalt night',
    mode: 'dark',
    bg: '#14161d',
    surface: '#1c1f29',
    border: '#2e3342',
    fg: '#eceef6',
    muted: '#9ba3b8',
    accent: '#8fa8ff',
    accentFg: '#060d2e',
  },
  {
    id: 'valve',
    name: 'Valve red',
    mode: 'dark',
    bg: '#1a1516',
    surface: '#241d1e',
    border: '#3a2f30',
    fg: '#f6eeee',
    muted: '#b3a2a2',
    accent: '#ff7d69',
    accentFg: '#2a0703',
  },
  {
    id: 'orchid',
    name: 'Orchid',
    mode: 'dark',
    bg: '#1a1620',
    surface: '#241f2c',
    border: '#393144',
    fg: '#f3eef8',
    muted: '#aaa0b8',
    accent: '#e592f0',
    accentFg: '#2a0630',
  },
  {
    id: 'moss',
    name: 'Moss',
    mode: 'dark',
    bg: '#161a14',
    surface: '#1e231b',
    border: '#31382b',
    fg: '#eff2ea',
    muted: '#a1aa98',
    accent: '#b9d870',
    accentFg: '#161f02',
  },
  {
    id: 'ink',
    name: 'Black and white',
    mode: 'dark',
    bg: '#111111',
    surface: '#1a1a1a',
    border: '#303030',
    fg: '#f4f4f4',
    muted: '#a3a3a3',
    accent: '#ffffff',
    accentFg: '#111111',
  },
  {
    id: 'paper',
    name: 'Paper light',
    mode: 'light',
    bg: '#fbfcfc',
    surface: '#f1f4f4',
    border: '#dde3e4',
    fg: '#14191b',
    muted: '#5c686d',
    accent: '#087a54',
    accentFg: '#ffffff',
  },
  {
    id: 'overcast',
    name: 'Overcast',
    mode: 'light',
    bg: '#eff2f6',
    surface: '#e4e9ef',
    border: '#cfd6df',
    fg: '#151a22',
    muted: '#535e6d',
    accent: '#2450c8',
    accentFg: '#ffffff',
  },
  {
    id: 'rose',
    name: 'Rose paper',
    mode: 'light',
    bg: '#fdf7f8',
    surface: '#f7ecef',
    border: '#ead8dd',
    fg: '#22161a',
    muted: '#725d66',
    accent: '#b3224f',
    accentFg: '#ffffff',
  },
  {
    id: 'manila',
    name: 'Manila',
    mode: 'light',
    bg: '#f6f2e7',
    surface: '#ede7d8',
    border: '#dad1bc',
    fg: '#1f1b13',
    muted: '#685e4b',
    accent: '#85500a',
    accentFg: '#ffffff',
  },
  {
    id: 'sage',
    name: 'Sage and plum',
    mode: 'light',
    bg: '#eef4ee',
    surface: '#e2ebe3',
    border: '#cad7cc',
    fg: '#13201a',
    muted: '#506257',
    accent: '#8a2c6b',
    accentFg: '#ffffff',
  },
];

export const DEFAULT_PALETTE = PALETTES[0];

/** The palette that follows the current song's cover (coverPalette.ts). */
export const COVER_PALETTE_ID = 'cover';

export const DANGER = { dark: '#ff8f85', light: '#b3261e' };
