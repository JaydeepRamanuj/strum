# Handoff — Playback stopping between songs

**Date:** 2026-12-10
**Phase doc:** docs/phase-3-player.md
**Status:** Complete (device checks need the owner)
**Last commit:** 6afcf19 phase-3: keep playback going between songs on phones (this handoff is committed right after it)

## What was built
Bug: on phones, playback stopped after 2–3 songs, at the moment one song ended and the next should start. Likely cause: the next song was only requested then, and the silent wait (often a first-time Cloudinary transcode) let the phone suspend the app. This was found by reading the code, not reproduced on a device.

- `src/features/player/nextTrack.ts` (new): warms the next song's transcode when a song starts, and preloads the next song (streamed or downloaded) into one in-memory slot from mid-song.
- `src/features/player/playerStore.ts`:
  - song changes use the preloaded copy;
  - 12 s stall watchdog;
  - recovery on `visibilitychange` and `online`;
  - auto-advanced songs get the long retry budget;
  - play while offline keeps the position (also for a queue restored while offline);
  - play after the queue ended starts from the first song.
- `src/features/player/audioEngine.ts`: reports `stalled`; the second `prefetch` audio element is gone; a late `pause` event from swapping songs is ignored.
- Tests: 278 passing.

## Acceptance criteria
- [x] Watchdog, long budget on auto-advance, decode skip, visibility/online recovery, preload used and discarded, warm-up request, end-of-queue restart, offline play position — `playerStore.test.ts`
- [x] `npm run build` and `npm run test` pass; ESLint passes
- [x] Formatting passes with `npx prettier --check . --end-of-line auto` (see known issues about `npm run lint`)
- [ ] Android, screen locked, 5+ songs in a row, including songs never played before — needs owner verification
- [ ] iOS installed PWA, screen locked, several song changes — needs owner verification (iOS may still pause; see `docs/README.md`, constraint 4)
- [ ] Airplane mode on mid-queue, then off: the preloaded next song still starts, and playback carries on once back online — needs owner verification
- [ ] Open the app after playback stalled: it resumes by itself — needs owner verification

## Deviations from plan
- `docs/phase-3-player.md` updated: preload design, watchdog, recovery, and play after the queue ends (now restarts from the first song).
- `docs/00-what-you-need-to-provide.md`: eager transformation added to the upload preset settings.
- A song skipped during auto-advance passes the long retry budget to the one after it.

## Deferred / known issues
- `npm run lint` fails on this Windows checkout: `core.autocrlf=true` gives files CRLF endings and Prettier expects LF (82 files, nearly all untouched here). A `.gitattributes` with `* text=auto eol=lf` would fix it; not done as it is outside this fix.
- Preloading uses extra bandwidth when songs are skipped after the middle (Cloudinary free tier).
- Not tried in a browser: playing needs a Google sign-in.

## Owner action needed
- Cloudinary console → Settings → Upload → your unsigned preset → add an **eager transformation** `br_128k,f_mp3` (format `mp3`) with **Eager async** on. This only affects new uploads; older songs are covered by the player's warm-up.
- Then upload one song with cover art and check both succeed: the same preset is used for covers, where an audio transformation does not apply (untested). Check the song's derived assets list shows the 128k MP3, and that playing it adds no second one.
- Deploy, reload the app on your phone (tap **Reload** in the update toast) and do the device checks above.
- To watch the network at song boundaries: USB-debug the Android phone, open `chrome://inspect` on the computer, **Inspect** the Strum tab, Network tab. Expect a 2-byte `206` request for the next song when one starts, a full request around mid-song, and no request at the switch.
- Pending owner actions from handoffs 11–13 still apply.

## How to run
- `npm run dev` · `npm run lint` · `npm run build` · `npm run test`

## Next phase
- None planned. If playback still stops on a device, note the phone, browser, and what the Network tab shows at the stop.

## Continuation prompt
```text
You are continuing the Strum project in this repository.

1. Read AGENTS.md and follow it.
2. Read docs/README.md.
3. Read the latest handoff: docs/handoffs/14-player-gap-fixes.md
4. All planned phases are built. Work on the owner's next request. If it is a new feature, write a phase doc under docs/ first.

Before coding, confirm the repo state matches the handoff and list any owner actions from the handoff that are still pending. When the work is complete, follow the "Definition of done" in AGENTS.md: write the next handoff file, commit, and give me the next continuation prompt.
```
