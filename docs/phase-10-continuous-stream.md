# Phase 10 — Continuous stream (no gap between songs)

**Goal:** on Android, playback keeps going song after song with the screen locked. The `<audio>` element never stops between songs, so the phone never sees "nothing playing" and has no reason to freeze the app.

**Why:** handoff 14 preloaded the next song into memory, but the switch still worked by giving the element a new `src`. Each switch is a moment with no media playing; on the owner's phone (Android, installed PWA) playback stopped there after 2–3 songs, the lock-screen card disappeared, and the app was found on the next song at 0:00, not restarted.

---

## Tasks

### 10.1 App version in Settings
- `vite.config.ts` defines `__APP_VERSION__` (short git commit) and `__BUILD_TIME__` at build time; falls back to `dev` without git.
- Settings shows an **About** section: "Strum <version> · built <date>". Lets the owner confirm which build a phone runs.

### 10.2 Continuous stream with Media Source Extensions (MSE)
- One `MediaSource` is attached to the single `<audio>` element. Songs are downloaded whole into memory (as the preload already did) and appended to one `SourceBuffer` back to back, so the element plays one endless stream.
- MP3 only (`audio/mpeg` in MSE): used when the browser supports it and the source is MP3 (the default 128k stream, its downloaded copies, or an original that is MP3). Otherwise the engine falls back to the previous behaviour (one `src` per song, next song preloaded as a blob).
- iPhone Safari has no `MediaSource` (only `ManagedMediaSource` on iOS 17.1+), so iOS keeps the fallback. Not attempted here.
- `src/features/player/mp3Frames.ts`: reads MPEG audio layer III frame headers, skips ID3v2 tags and the Xing/Info header frame, and indexes frames so the stream can be cut at frame boundaries and timed exactly (seek, song lengths).
- `src/features/player/trackData.ts`: downloads one song (stream URL or downloaded copy's object URL) into a growing buffer and indexes it as it arrives.
- `src/features/player/mseStream.ts`: the stream itself:
  - appends at most ~60 s ahead of the play position and removes what was played more than ~30 s ago (Chrome caps an audio `SourceBuffer` at ~12 MB);
  - appends the next song directly after the current one; when the play position crosses into it, reports `advanced`;
  - when the current song ends and nothing is queued, pauses and reports `ended`;
  - seeking outside what is buffered re-appends from the right frame (the bytes are still in memory);
  - on `QuotaExceededError`, keeps less ahead and frees played data.
- `audioEngine.ts` API: `load(track, startAt)`, `setNext(track | null)`, `hasLocal(songId)`, plus the existing play/pause/seek/volume. A track is `{ id, url, mp3 }`. The engine owns `blob:` URLs it is given and revokes them when done.
- New engine event `advanced { id, playing }`: playback moved into the next song without a reload. The store updates the index, the lock-screen card, play counting and the watchdog; nothing is reloaded.
- Repeat one: the current song is queued as its own next song, so it loops without stopping too.
- `nextTrack.ts` keeps only the transcode warm-up; preloading moved into the engine.

## Acceptance criteria
- Version and build date show in Settings.
- Unit tests: MP3 frame index (ID3, Xing, sizes, timing, resync), stream (back-to-back append, advance, end, seek re-append, eviction, quota), store (`advanced`, next-song selection, repeat one, fallback `ended`).
- `npm run build`, `npm run test`, ESLint pass.
- Needs owner verification: Android installed PWA, screen locked, 10+ songs in a row; the lock-screen card stays and updates per song; seeking, next/previous, repeat one, downloaded songs offline.
