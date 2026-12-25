# Handoff — Phase 14: Studio redesign and themes

**Date:** 2026-12-25
**Phase doc:** docs/phase-14-studio-redesign.md
**Status:** Partial. Every page is rebuilt and works; the close comparison with the prototype and two docs are left.
**Last commit:** 9a8df21 phase-14: rebuild every page in the Studio design, with themes (this handoff is committed right after it)

## What was built
- **Themes** — `src/features/theme/`: 13 palettes in `palettes.ts` (Emerald is the default) plus "From the cover" (`coverPalette.ts`, `useCoverPalette.ts`). Chosen in Settings → Appearance (`PalettePicker.tsx`), saved on the device, painted before the app loads by the script in `index.html`. Tokens are in `src/index.css`.
- **Waveforms** — `src/features/player/mp3Loudness.ts`, `waveform.ts`, `waveformStore.ts`, `Waveform.tsx`. Read from the loudness in each MP3 frame while the player downloads the song, then kept on the device. No data or rules change. Against properly decoded audio the bars correlated about 0.92 on a music-like test file.
- **Shared parts** — `src/components/`: `Popover` (menus and selects; sheets on phones), `Menu`, `Select`, `Modal`, `Segmented`, `SearchField`, `CollectionHeader`, `SectionHeading`, `BackLink`, `Checkbox`, `ProgressBar`, `fieldStyles.ts`, `buttonStyles.ts`, `cardGrid.ts`.
- **Frame** — `src/components/layout/`: sidebar with live rooms, pins and playlists; player bar; queue as a side panel on wide screens (`QueuePanel.tsx`, remembered) and a sheet on phones. Now Playing is inside the layout.
- **Quick search** — `src/features/search/QuickSearch.tsx`: ⌘K / Ctrl K, and the search box on Home on phones.
- **Rooms** — `RoomTimeline.tsx` and `roomSchedule.ts`: the schedule with clock times. `RoomQueue.tsx` is gone.
- **Songs** — `src/features/library/SongList.tsx` with `SongRow.tsx`: a table on wide pages, two-line rows on narrow ones.
- **Reference and preview** — `docs/design/studio-prototype.html` (approved by the owner) and `docs/design/preview/` (runs the real app with sample data; see its README).

## Acceptance criteria
- [x] Every page opens at 1440 and 375 px without errors or sideways scrolling — `docs/design/preview/smoke.mjs`, 24 routes, Chromium.
- [x] Every palette keeps text readable — `palettes.test.ts`, including "From the cover" over a wide range of colours.
- [x] The palette is remembered on the device — `PalettePicker.test.tsx`.
- [x] `npm run lint`, `npm run test` (440 passing, with `VITE_*` set) and `npm run build` pass.
- [ ] Every page matches the prototype — **not finished.** Only Home, a room, a playlist and Settings were looked at in the running app (they match). See "Deferred".
- [ ] No flash of other colours at startup with a light palette, and no sideways scrolling at 320 px — not checked in a browser yet.
- [ ] On real phones: menus and dialogs as sheets, dragging in the queue and in a room, the status bar with a light palette — needs owner verification.

## Deviations from plan
- None from the phase doc. Decision 2 ("dark only") was replaced; `docs/00-what-you-need-to-provide.md` is updated.

## Deferred / known issues
To finish this phase:
1. **Compare each page with the prototype** at 1440 and 375 px using the preview: Search, Discover (three tabs), Trending (three tabs), Rooms, your own room when live, Library (songs, select mode, playlists, downloads), Upload with files, Now Playing with a song playing, a friend's playlist, an artist, a folder, the sign-in pages, and the empty and offline states. Fix differences.
2. **Click through the behaviour** in the preview: row menus, all dialogs, selects inside dialogs, quick search, dragging (queue, playlist, room), seeking, joining and leaving a room, hosting with requests, changing palette (also "From the cover"), and the waveform appearing once a song has downloaded.
3. Check a few light palettes on several pages, and 320 px.
4. Update `docs/README.md` (tech stack: Geist, palettes, waveforms) and the styling notes in `AGENTS.md` (tokens only, `SongList`, `@container/main`).

Known limits:
- A song shows a plain bar until it has downloaded once on that device. On iPhones a streamed song isn't kept as a file, so its waveform appears only once it has been a "next" song or was downloaded for offline.
- Playlist covers use the 2×2 mosaic from four songs up; with fewer they show one cover.

## Owner action needed
- Nothing new for this phase: no rules or data change.
- Still pending from handoff 18: publish `firestore.rules` (phases 11–13), the second-account checks, the locked-screen test (15) and the Cloudinary eager transformation (14).

## How to run
- `npm run dev` (needs `.env.local`) · `npm run build` · `npm run lint` · `npm run test` (needs the `VITE_*` values; any dummy values will do)
- Real app with sample data: `npx vite --config docs/design/preview/vite.config.mjs`, then `node docs/design/preview/smoke.mjs <folder> [song.mp3]`. An MP3 can be made with `ffmpeg`.

## Next phase
- Finish phase 14 (docs/phase-14-studio-redesign.md), starting with "Deferred" above.

## Continuation prompt
```text
You are continuing the Strum project in this repository, on branch claude/clever-turing-fhgc9i.

1. Read AGENTS.md and follow it.
2. Read docs/README.md.
3. Read the latest handoff: docs/handoffs/19-phase-14-studio-redesign.md
4. Finish Phase 14 — Studio redesign and themes, as described in docs/phase-14-studio-redesign.md. Every page is already rebuilt. What is left is under "Deferred / known issues" in the handoff: compare each page of the real app with the approved prototype (docs/design/studio-prototype.html) using the preview in docs/design/preview, click through the behaviour, fix what differs, then update docs/README.md and AGENTS.md.

Before coding, confirm the repo state matches the handoff and list any owner actions from the handoff that are still pending. When the phase is complete, follow the "Definition of done" in AGENTS.md: update the handoff, commit, push to the same branch, and give me the next continuation prompt.
```
