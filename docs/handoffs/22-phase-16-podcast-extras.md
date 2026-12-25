# Handoff — Phase 16: Podcast extras

**Date:** 2026-12-25
**Phase doc:** docs/phase-16-podcast-extras.md
**Status:** Complete. Needs the phase 15 rules published, then checks on real devices by the owner.
**Last commit:** 131801f phase-16: keep a part's place when the one before it is still loaded, and update docs (this handoff is committed right after it)

## What was built
- **Speed** — `SpeedButton.tsx` on Now Playing and in the desktop player bar: 0.8 to 2×, remembered on the device. `playerStore.ts` decides (`playbackRate`: episodes only, not in rooms), `audioEngine.setRate` applies it, `mediaSession.ts` reports it. `Menu` items can be `checked`.
- **Downloads** — an episode from its menu, a whole podcast from the podcast's menu, yours or a friend's. The existing store (`downloadsStore.ts`) holds them; `downloadedPodcasts` lists them by podcast, `downloadedSongs` leaves them out. `DownloadedEpisodes.tsx` shows them in Library → Downloads; `PodcastDownloadNote.tsx` on the podcast's page. `songSource.ts` picks the file, for playing and for downloading.
- **Offline** — a series doesn't jump over a part that isn't downloaded: it says so and waits (`nextDownloadedIndex`, `loadCurrent` in `playerStore.ts`).
- **Search** — `podcastHits.ts` for the Search page (title, person, episode titles); `quickSearchItems.ts` for quick search (title).
- **Fixed on the way** — reports from the previous song are ignored while the next one isn't loaded, so a place can't be saved for the wrong part; a song that couldn't load offline is loaded when play is pressed back online.
- No new Firestore data or rules.

## Acceptance criteria
Checked in the preview (the real app in Chromium with sample data and a real 31-minute MP3; Firebase and Cloudinary faked) unless it says otherwise.
- [x] Speed after a reload, a seek and in the next part — measured 1.96× at 2×; a song after it and a room play at 1×, and leaving the room brings the speed back.
- [x] At 2× an episode is marked as finished and its place is saved — clicked through, and `progressTracker.test.ts`.
- [x] The lock screen gets the real speed — the values given to the browser.
- [ ] …and shows it correctly on a phone — needs owner verification.
- [x] A downloaded episode plays offline from where it was left — MP3, and M4A (resumed at 14:00).
- [x] Offline, a series waits at a part that isn't downloaded, says so, and carries on when the connection is back.
- [x] A whole series downloads from its menu; downloaded parts aren't fetched again — clicked through, and `downloadsStore.test.ts`.
- [x] Downloads of a deleted podcast still play and can be removed — clicked through with an own podcast.
- [ ] …and of one a friend made private — the same code, but needs owner verification with a second account.
- [x] Downloaded songs list, play and shuffle without episodes mixed in. Their format on the device didn't change.
- [x] Search by title, person and episode title; quick search by title.
- [x] No sideways scrolling at 320 px — `smoke.mjs`, 32 routes at 1440, 375 and 320 px, no errors; also Downloads, Now Playing and Search with content.
- [x] `npm run lint`, `npm run test` (535 passing, with `VITE_*` set) and `npm run build` pass.

## Deviations from plan
- None. Details settled while building are in the phase doc.

## Deferred / known issues
- New parts of a series aren't downloaded by themselves; "Download all parts" fetches what is missing.
- A download that is running can only be stopped from "Remove all" in Downloads, as for songs.
- A downloaded podcast that is gone plays only its downloaded parts, one after the other.
- If the app is killed while playing at 2×, up to 30 s of the episode can be heard again.
- Two things were tested only in Chromium: speed on iPhone, and whether long downloads (tens of MB each) fit in the storage a phone allows.
- Everything under "Deferred" in handoff 21 except speed, downloads and search still stands.

## Owner action needed
1. **Publish `firestore.rules`** (console → Firestore → Rules) if that isn't done. Phase 16 changed nothing in it, but podcasts don't load or save without it.
2. The checks in handoff 21: the rules with a second account, and the locked-screen test.
3. On a real phone:
   - Play an episode at 1.5×, lock the screen: the time on the lock screen keeps up, and the voice sounds normal. Play a song next: normal speed.
   - Download a series, turn on flight mode, close and reopen the app: it plays from where you were.
   - Remove the download of one part and play the part before it to its end: Strum says the next one isn't downloaded and doesn't jump over it.
4. With a second account: download a friend's podcast, then have the friend make it private. It should still be in Library → Downloads, play, and be removable.
5. Merging pull request 6 brings in phases 15 and 16 together.

## How to run
- `npm run dev` (needs `.env.local`) · `npm run build` · `npm run lint` · `npm run test` (needs the `VITE_*` values; any dummy values will do)
- Real app with sample data: `npx vite --config docs/design/preview/vite.config.mjs`, then `node docs/design/preview/smoke.mjs <folder> [song.mp3]`. The preview has no service worker, so a page opened for the first time offline doesn't load there; the real build stores all pages.

## Next phase
- None planned. Ideas: transcripts, quizzes, downloading new parts by itself, a second Cloudinary preset for podcasts (handoff 21). Agree one with the owner and write its phase doc first.

## Continuation prompt
```text
You are continuing the Strum project in this repository.

1. Read AGENTS.md and follow it.
2. Read docs/README.md.
3. Read the latest handoff: docs/handoffs/22-phase-16-podcast-extras.md
4. Ask me what phase 17 should be, write docs/phase-17-<name>.md for it, and implement it once I agree.

Before coding, confirm the repo state matches the handoff and list any owner actions from the handoff that are still pending. When the phase is complete, follow the "Definition of done" in AGENTS.md: write the next handoff file, commit, and give me the next continuation prompt.
```
