# Handoff — Phase 14: Studio redesign and themes

**Date:** 2026-12-25
**Phase doc:** docs/phase-14-studio-redesign.md
**Status:** Complete. Checks on real phones need the owner.
**Last commit:** 0d3b217 phase-14: match every page and dialog to the prototype (this handoff is committed right after it)

## What was built
- **Themes** — `src/features/theme/`: 13 palettes in `palettes.ts` (Emerald is the default) plus "From the cover" (`coverPalette.ts`, `useCoverPalette.ts`). Chosen in Settings → Appearance (`PalettePicker.tsx`), saved on the device, painted before the app loads by the script in `index.html`. Tokens are in `src/index.css`.
- **Waveforms** — `src/features/player/mp3Loudness.ts`, `waveform.ts`, `waveformStore.ts`, `Waveform.tsx`. Read from the loudness in each MP3 frame while the player downloads the song, then kept on the device. No data or rules change. Against properly decoded audio the bars correlated about 0.92 on a music-like test file.
- **Shared parts** — `src/components/`: `Popover` (menus and selects; sheets on phones), `Menu`, `Select`, `Modal`, `Segmented`, `SearchField`, `CollectionHeader`, `SectionHeading`, `BackLink`, `Checkbox`, `ProgressBar`, `fieldStyles.ts`, `buttonStyles.ts`, `cardGrid.ts`.
- **Frame** — `src/components/layout/`: sidebar with live rooms, pins and playlists; player bar; queue as a side panel on wide screens (`QueuePanel.tsx`, remembered) and a sheet on phones. Now Playing is inside the layout and opens without the queue; its own switch (`useQueuePanel.ts`) leaves the panel on other pages alone.
- **Quick search** — `src/features/search/QuickSearch.tsx`: ⌘K / Ctrl K, and the search box on Home on phones.
- **Rooms** — `RoomTimeline.tsx` and `roomSchedule.ts`: the schedule with clock times. `RoomQueue.tsx` is gone. After merging `main`, Restart room and the song picker's Playlists tab (handoff 19) are in the new design too; the tab replaces the prototype's "All songs" list.
- **Songs** — `src/features/library/SongList.tsx` with `SongRow.tsx`: a table on wide pages, two-line rows on narrow ones.
- **Reference and preview** — `docs/design/studio-prototype.html` (approved by the owner) and `docs/design/preview/` (runs the real app with sample data; see its README).

## Acceptance criteria
- [x] Every page matches the prototype at 375 and 1440 px, in Emerald — 33 pages and states and 17 menus and dialogs (the "room closed" one included) were captured from both and compared side by side in Chromium. Differences that were left are under "Deviations".
- [x] Every palette keeps text readable — `palettes.test.ts`, including "From the cover" over a wide range of colours. Five light palettes were also looked at on five pages, at both widths.
- [x] The palette is remembered and in place before the first paint — `PalettePicker.test.tsx`; and with the production build and the app's scripts blocked, the page already had a light palette's background, colour scheme and status bar colour.
- [x] Everything that worked before still works — clicked through in the preview: song and playlist menus, all their dialogs, bulk select, selects inside dialogs, quick search, seeking, dragging (queue, playlist, room), joining, requesting and leaving, hosting with requests, uploading, downloads and offline, every palette, waveforms. Sample data only, not real Firebase or Cloudinary.
- [x] No sideways scrolling at 320 px — `docs/design/preview/smoke.mjs`, 24 routes at 1440, 375 and 320 px, no errors.
- [x] `npm run lint`, `npm run test` (448 passing, with `VITE_*` set) and `npm run build` pass.
- [ ] On real phones (iPhone and Android) — needs owner verification: menus and dialogs as sheets, dragging in the queue and in a room, the status bar with a light palette, the keyboard over a dialog.

## Deviations from plan
- Decision 2 ("dark only") was replaced; `docs/00-what-you-need-to-provide.md` is updated.
- Kept although the prototype doesn't show it, because it was there before or is useful: the globe on public playlists' cards and on your own public songs in a playlist, "Shared by" in My top songs and Recently played, a room's usual times on phones, column headings in Search, artists sorted by number of songs, and the longer note next to "Public" in Edit song.
- Songs without a cover keep their coloured gradient; only files being uploaded and "Nothing playing" use the plain tile.

## Deferred / known issues
None deferred.

Known limits:
- In a room, the queue's "File" line has no size: rooms don't store it.
- A song shows a plain bar until it has downloaded once on that device. On iPhones a streamed song isn't kept as a file, so its waveform appears only once it has been a "next" song or was downloaded for offline.
- Playlist covers use the 2×2 mosaic from four songs up; with fewer they show one cover.

## Owner action needed
- Try the new design on your phones (the open item under "Acceptance criteria"). No rules or data change in this phase.
- From handoff 19: on the live site, start a room with one song, stop and restart it, and add a playlist.
- Still pending from handoff 18: publish `firestore.rules` (phases 11–13), the second-account checks, the locked-screen test (15) and the Cloudinary eager transformation (14).

## How to run
- `npm run dev` (needs `.env.local`) · `npm run build` · `npm run lint` · `npm run test` (needs the `VITE_*` values; any dummy values will do)
- Real app with sample data: `npx vite --config docs/design/preview/vite.config.mjs`, then `node docs/design/preview/smoke.mjs <folder> [song.mp3]`. An MP3 can be made with `ffmpeg`.

## Next phase
- None is planned: phase 14 is the last phase doc. Agree the next piece of work with the owner and write `docs/phase-15-*.md` first. Ideas are under "Out of scope" in `docs/README.md`.

## Continuation prompt
```text
You are continuing the Strum project in this repository.

1. Read AGENTS.md and follow it.
2. Read docs/README.md.
3. Read the latest handoff: docs/handoffs/20-phase-14-studio-redesign.md
4. Phase 14 is complete and no next phase is written yet. Ask me what I want next, then write it up as docs/phase-15-<slug>.md (goal, decisions, tasks, acceptance criteria) and implement it once I agree.

Before coding, confirm the repo state matches the handoff and list any owner actions from the handoff that are still pending. When the phase is complete, follow the "Definition of done" in AGENTS.md: write the next handoff file, commit, and give me the next continuation prompt.
```
