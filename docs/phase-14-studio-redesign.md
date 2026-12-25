# Phase 14 — Studio redesign and themes

**Goal:** give every page the "Studio" look the owner approved in an interactive prototype
(25 Dec 2026), and let each user pick the colours.

## Owner decisions
- The Studio design system on every page: hairlines instead of cards, small radii, Geist, a waveform as
  the seek bar, and a room shown as a timeline with clock times.
- Many palettes, easy to add to. **Emerald is the default.** Users switch in Settings → Appearance.
- Both dark and light palettes (this replaces decision 2, "dark only").

## Approaches considered
| How to get waveforms | Trade-off |
|---|---|
| **Read each MP3 frame's loudness while the player downloads it (chosen)** | Works for every song, old and new, with no new data or rules. A song shows a plain bar until it has downloaded once on that device. |
| Decode the file at upload and save the peaks with the song | Instant everywhere, but needs a data and rules change, and a pass over every old song. |

| How to do palettes | Trade-off |
|---|---|
| **One set of CSS variables, set on the page (chosen)** | A palette is one line of data; components never mention a colour. |
| Tailwind `dark:` variants | Two looks only, and every component has to be written twice. |

## Design rules
- **Colours** come only from the tokens in `src/index.css`: `bg` (page), `surface` (panels), `border`
  (hairlines), `fg`, `muted`, `accent`, `accent-fg` (text on the accent), plus `tint` (the current row),
  `hover` and `selected`, which are mixed from the others. Never use raw palette colours.
- **Palettes** live in `src/features/theme/palettes.ts`. To add one, add an entry; a test checks its contrast.
  "From the cover" is worked out from the current song's cover (`coverPalette.ts`).
- **Text:** `text-sm` (14 px) for most things, `text-xs` (13 px) for secondary lines. No all-caps labels.
- **Lists** are rows divided by hairlines, edge to edge. In a wide page they become a table with columns
  (`SongList`). Width is measured on the page area (`@container/main`), not the window, because the
  sidebar and queue take their share.
- **Phones:** menus, choices and dialogs open as sheets from the bottom.

## Tasks
1. Tokens, fonts, palettes, theme store, "From the cover", no flash of the wrong colours at startup.
2. Waveforms from MP3 frames, kept on the device.
3. Shared components: buttons, fields, segmented control, select, menu, dialogs, toasts, empty states.
4. App frame: sidebar, player bar, queue panel, phone mini player and tab bar.
5. Quick search (⌘K / Ctrl K).
6. Pages: Home, Search, Discover, Trending, Rooms, Library, playlists, folders, Upload, Settings,
   Now Playing, sign-in pages.
7. Settings → Appearance.

## Acceptance criteria
- Every page matches the prototype at phone (375 px) and desktop widths, in Emerald.
- Every palette keeps text readable: 4.5:1 for normal text, 7:1 for main text.
- The chosen palette is remembered on the device and is in place before the first paint.
- Everything that worked before still works; no feature is removed.
- No sideways scrolling at 320 px.

## Out of scope
- Syncing the palette between a user's devices.
