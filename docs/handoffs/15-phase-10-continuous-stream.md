# Handoff — Phase 10: Continuous stream and app version

**Date:** 2026-12-10
**Phase doc:** docs/phase-10-continuous-stream.md
**Status:** Complete (device checks need the owner)
**Last commit:** 9779264 phase-10: play songs as one continuous stream so playback never stops between songs (this handoff is committed right after it)

## What was built
Bug carried over from handoff 14: on the owner's Android phone (installed PWA, screen locked), playback stopped after 2–3 songs at a song change. The lock-screen card disappeared, and the app was found on the next song at 0:00, not restarted. So the next song was chosen, but the phone never let it start. The element stopped at every song change (a new `src`), and that moment let the phone freeze the app.

- **App version** — `vite.config.ts` bakes in the short git commit (`+local` if built with uncommitted changes) and build time; `src/features/settings/AboutSection.tsx` shows them at the bottom of Settings.
- **Continuous stream** — `src/features/player/mseStream.ts`: one Media Source on the single `<audio>` element. The current song and the next one are appended back to back (about 60 s ahead of the play position; audio played more than 30 s ago is removed), so the element never stops between songs. Crossing into the next song is reported as `advanced`; the end with nothing next pauses and reports `ended`; seeks outside the buffer append again from the right frame.
- `src/features/player/mp3Frames.ts` — MP3 frame index (skips ID3 tags and the Xing/Info frame; resyncs over junk) for frame-exact cuts and timing.
- `src/features/player/trackData.ts` — downloads a song (stream or a downloaded copy's object URL) into memory and indexes it as it arrives.
- `src/features/player/audioEngine.ts` — new API: `load(track, startAt)`, `setNext(track)`, `hasLocal(id)`; event `advanced { id, playing }`. Uses the stream when MSE can play MP3, else one file per song, with the next song preloaded and swapped in on `ended` (also reported as `advanced`). The engine owns `blob:` URLs it is given.
- `src/features/player/playerStore.ts` — hands the next song to the engine from mid-song (`syncNext`). Under repeat one, the next song is the song itself, so it loops without stopping. Handles `advanced`: updates the index, play counting, warm-up and watchdog, and loads nothing. The object-URL bookkeeping moved into the engine.
- `src/features/player/nextTrack.ts` — only the transcode warm-up is left.
- `src/config/cloudinary.ts` — `streamIsMp3(format)`.
- Tests: 309 passing (new: `mp3Frames.test.ts`, `mseStream.test.ts` with a fake MediaSource, store tests for `setNext`/`advanced`).

## Acceptance criteria
- [x] Version and build date in Settings — the build output contains the commit hash in the Settings chunk.
- [x] Frame index, stream (back-to-back append, advance, end, seek re-append, eviction, quota, failed downloads, repeat one) and store behaviour — unit tests.
- [x] Real browser (Chrome, in-app browser, generated silent MP3s): stream plays a→b→c with no pause or buffering at the changes; `ended` at the end of the queue; seek forward/back outside the buffer resumes at the right place; repeat one loops; the real player store with 4 queued songs advances through all of them and stops at the end, downloading each song once; one-file fallback advances and ends.
- [x] `npm run build`, `npm run test`, ESLint and `npx prettier --check . --end-of-line auto` pass.
- [ ] Android installed PWA, screen locked, 10+ songs in a row: playback continues and the lock-screen card stays and changes song — needs owner verification.
- [ ] Seek, next/previous, repeat one and shuffle on the phone; a downloaded song played in airplane mode, including as the next song — needs owner verification.
- [ ] iPhone: unchanged behaviour (fallback) — needs owner verification if friends use iPhones.

## Deviations from plan
- The browser check found that a Media Source with `duration = Infinity` counts as live, and Chrome refuses seeks past the buffered audio. It uses a finite 1e8 s instead (covered by a test). Documented in the code.
- `docs/phase-3-player.md` (engine API and song-change section) and `docs/README.md` (phase table) updated.
- The on-device event log was offered but not asked for, so it was not built.

## Deferred / known issues
- iOS 17.1+ has `ManagedMediaSource`, which could give iPhones the continuous stream too — not attempted; would be its own phase.
- Each song is downloaded whole into memory (about 1 MB a minute at 128 kbps). A very long upload (an hour-long mix) needs ~60 MB of memory while it plays.
- A Media Source that hits an error (e.g. a broken MP3) is replaced by a new one on the store's retry; that reload is the old "new src" switch.
- `npm run lint` still fails on this Windows checkout because of CRLF endings (see handoff 14); a `.gitattributes` with `* text=auto eol=lf` would fix it.
- The second Cloudinary request at a song's start (2-byte warm-up) is kept; with eager transforms on the preset it could be dropped later.

## Owner action needed
- Deploy, open the app, tap **Reload** on the update message, then check **Settings → About** shows version `9779264` or later (the handoff commit's hash once built after it).
- Test on the phone with the screen locked for 10+ songs. If it still stops, note: the version shown, whether the lock-screen card disappears, and what the Network tab shows via `chrome://inspect` (expect one full request per song around its middle, and none at the change).
- Pending owner actions from handoffs 11–14 still apply (Cloudinary eager transformation from handoff 14).

## How to run
- `npm run dev` · `npm run build` · `npm run test` · `npx eslint .` · `npx prettier --check . --end-of-line auto`

## Next phase
- None planned. If the phone test passes, consider iOS `ManagedMediaSource` or the on-device event log; if it fails, start from the owner's notes above.

## Continuation prompt
```text
You are continuing the Strum project in this repository.

1. Read AGENTS.md and follow it.
2. Read docs/README.md.
3. Read the latest handoff: docs/handoffs/15-phase-10-continuous-stream.md
4. All planned phases are built. Work on the owner's next request. If it is a new feature, write a phase doc under docs/ first.

Before coding, confirm the repo state matches the handoff and list any owner actions from the handoff that are still pending. When the work is complete, follow the "Definition of done" in AGENTS.md: write the next handoff file, commit, and give me the next continuation prompt.
```
