# Handoff — Phase 15: Podcasts

**Date:** 2026-12-25
**Phase doc:** docs/phase-15-podcasts.md
**Status:** Complete. Needs the new rules published, then checks on the live site by the owner.
**Last commit:** da3ac82 phase-15: refine podcast screens and document the data model (this handoff is committed right after it)

## What was built
- **Pages** — `src/features/podcasts/`: `PodcastsPage` (/podcasts), `PodcastPage` (/podcast/:id), `PodcastUploadPage` (/podcasts/upload, `?to=<id>` adds parts). Tabs in Discover (`DiscoverPodcastsTab`) and Library (`LibraryPodcasts`), "Continue listening" on Home (`HomePodcasts`), a sidebar link.
- **Order and progress** — `progress.ts` (what to continue, which part was skipped), `progressTracker.ts` (saves the place while listening), `playPodcast.ts`.
- **Data** — `podcastApi.ts`, `podcastData.ts`, `podcastStore.ts`, filled by `usePodcastSession.ts`; rules for `podcasts`, `publicPodcasts` and `podcastProgress` in `firestore.rules`.
- **Upload** — `podcastUpload.ts`: orders files by the numbers in their names, refuses files over the limit before uploading, retries only what failed, carries on while the user moves around the app.
- **Player** — `playerStore.ts`: an episode in the queue is a `Song` with `podcast` set. It starts where it was left, ignores shuffle and repeat, and isn't skipped when it can't play. `Track.progressive` lets the browser stream only the part that is heard. 15-second jumps (`SkipSeconds.tsx`), `NowPlayingEpisode.tsx`.
- **Editing** — details, cover, a part, reorder, share, delete; restoring in Settings → Deleted files.
- **Shared parts** — `SwitchField` (taken out of `EditSongModal`), `Cover` has an `icon`.
- **Prototype and preview** — podcast screens in `docs/design/studio-prototype.html` (approved by the owner) and sample podcasts in `docs/design/preview/`.

## Acceptance criteria
Checked in the preview (the real app in Chromium with sample data and a real 31-minute MP3; Firebase and Cloudinary faked) unless it says otherwise.
- [x] Upload in file-name order; order, titles and descriptions can be changed before and after — clicked through, and `podcastUpload.test.ts`.
- [x] A file over the limit is refused first — with a 51 MB file.
- [x] Retrying uploads only the failed file — `podcastUpload.test.ts`.
- [x] Parts play in order with shuffle on; a single stops at its end — clicked through, and `playerStore.podcast.test.ts`.
- [x] Coming back continues at the same place — clicked through; the browser asked for the file from minute 19 on.
- [ ] …also on another device — needs owner verification.
- [x] Skipping ahead offers the earlier part — clicked through, and `PodcastPage.test.tsx`.
- [ ] Friends see a shared podcast, with parts added later; not a private or deleted one — needs owner verification with a second account.
- [x] Podcasts don't appear in songs, Trending, Top songs, playlists or rooms.
- [x] Deleted podcasts and parts can be restored — a podcast clicked through; a part in `deletedPodcasts.test.ts`.
- [x] No sideways scrolling at 320 px — `smoke.mjs`, 32 routes at 1440, 375 and 320 px, no errors.
- [x] `npm run lint`, `npm run test` (514 passing, with `VITE_*` set) and `npm run build` pass.

## Deviations from plan
- Compared with the prototype: no speed button and podcasts aren't in Search yet (phase 16, as planned); "Play next" on a song stays available during a series and puts it after the current part. The phase doc has the details settled while building.

## Deferred / known issues
- Playback speed, offline downloads, podcasts in Search and quick search — phase 16.
- The rules can't look inside a podcast's list of episodes. The app only plays `res.cloudinary.com` addresses.
- If the preset makes a 128 kbps copy of every upload (the eager transformation), MP3 and M4A episodes get one too that is never used, so they take more Cloudinary space. A second preset without it for podcasts would avoid that.
- Formats other than MP3 and M4A play from Cloudinary's copy. Over 40 MB that copy exists only if the preset makes it at upload, and long files can take a few minutes; until then the app says to try again later.
- There is a short gap between parts. On a phone with a locked screen the next part should start by itself, but this is only checked on desktop.

## Owner action needed
1. **Publish `firestore.rules`** (console → Firestore → Rules). Podcasts don't load or save until then. The same file holds the rules for phases 11–13, if those are still waiting.
2. Check the rules on the live site, with a second account:
   - Upload a private series: the other account must not see it.
   - Share it: it shows up in Discover → Podcasts. Add a part, rename and reorder: the other account sees each change.
   - Make it private, or delete it: it disappears there. Restore it in Settings: it is back, and private.
   - Listen on a phone, then open Strum on a computer: "Continue listening" has the same place.
3. On a real phone: lock the screen near the end of a part and check that the next one starts.
4. Still pending from handoff 18: the locked-screen test (15) and the Cloudinary eager transformation (14). From 19: a room with one song, stopped and restarted. From 20: the design on phones.

## How to run
- `npm run dev` (needs `.env.local`) · `npm run build` · `npm run lint` · `npm run test` (needs the `VITE_*` values; any dummy values will do)
- Real app with sample data: `npx vite --config docs/design/preview/vite.config.mjs`, then `node docs/design/preview/smoke.mjs <folder> [song.mp3]`.

## Next phase
- Phase 16 — playback speed, offline downloads and search for podcasts. Not written yet: agree it with the owner and write `docs/phase-16-*.md` first. The prototype shows the speed button and search results. Speed also has to reach `mediaSession.ts`, which reports a rate of 1.

## Continuation prompt
```text
You are continuing the Strum project in this repository.

1. Read AGENTS.md and follow it.
2. Read docs/README.md.
3. Read the latest handoff: docs/handoffs/21-phase-15-podcasts.md
4. Write docs/phase-16-podcast-extras.md (playback speed, offline downloads and search for podcasts: goal, decisions, tasks, acceptance criteria), and implement it once I agree.

Before coding, confirm the repo state matches the handoff and list any owner actions from the handoff that are still pending. When the phase is complete, follow the "Definition of done" in AGENTS.md: write the next handoff file, commit, and give me the next continuation prompt.
```
