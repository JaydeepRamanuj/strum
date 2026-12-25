# Handoff — Phase 13: Rooms

**Date:** 2026-12-25
**Phase doc:** docs/phase-13-rooms.md
**Status:** Complete (rules and device checks need the owner)
**Last commit:** 91c60da phase-13: let a room's creator add songs again after it has closed (this handoff is committed right after it)

## What was built
- **Timeline** — `src/features/rooms/roomTimeline.ts`: current song and position worked out from the queue and its start time; skip, stop, add, move, remove. `serverClock.ts` corrects devices whose clock is wrong.
- **Following a room** — `roomSession.ts`: join, compare the player with the room every 5 s, leave, closed. Puts the listener's own queue back afterwards.
- **Player room mode** — `playerStore.ts`: `roomId`, `enterRoom`, `setRoomUpcoming`, `seekInRoom`, `exitRoom`. Skip, seek, shuffle, repeat and queue changes do nothing in a room; the room's queue isn't saved as the user's.
- **Screens** — `/rooms` (live first, then closed with usual times), `/rooms/:id`, details form, song picker (all songs or one playlist), requests. `RoomHost.tsx` shows the "is closed" message and request toasts on every page. New **Rooms** tab.
- **Data and rules** — `rooms/{ownerUid}` with `requests` (three slots per person) and `listeners`; `users/{uid}.clockAt`.
- **Fix found on the way** — plays weren't counted, and the queue wasn't saved, while the full-screen Now Playing page was open, because those hooks lived in `AppLayout`. They moved to `src/components/layout/PlayerSession.tsx`. Counts will rise faster than before on phones.

## Acceptance criteria
- [x] Timeline, following, closing, leaving, player locks, room page for listener and owner — unit and component tests (408 passing).
- [x] Two users in two Chromium browsers with real MP3 audio and a fake shared database: within 0.2 s of each other after joining, after a skip, and after a 4 s pause; request and accept; after **Stop room** the song played to its end and then both saw the closed message; with the creator's browser closed, the queue played on through a song change and the room closed by itself.
- [x] No sideways scrolling at 320 and 375 px.
- [x] `npm run lint`, `npm run test`, type check and `vite build` pass.
- [ ] Rules — needs owner verification (below). They have not been run anywhere yet.
- [ ] On real phones: two phones in one room, one with the screen locked through several songs; an iPhone if friends use one — needs owner verification.

## Deviations from plan
- None.

## Deferred / known issues
- Reloading the app leaves the room; join again from the Rooms tab.
- Listeners are refreshed every 90 s, so someone who closes the app is shown for up to about 3 minutes.
- Every listener streams their own copy, about 1 MB a minute each, from the Cloudinary allowance.

## Owner action needed
1. **Publish `firestore.rules`** before or together with deploying (Firebase console → Firestore Database → Rules → paste → Publish). It covers phases 11, 12 and 13. Until then Trending's Everyone tab, friends adding songs, and rooms don't work; the rest does.
2. **Check with a second account** (a friend's phone is easiest):
   - *Trending:* play a public song for 30 s → `trendingDays/{today}` has `counts.{songId}: 1`. A private song changes nothing.
   - *Collaborative playlist:* turn on "Let friends add songs" on a public playlist. The friend adds two songs and removes one; both changes show on your side. The friend sees no "Remove from playlist" on your songs. Turn it off: the friend's **Add songs** button goes away.
   - *Room:* create one, add songs, start it. The friend joins, requests a song, you accept it. Skip a song, then press **Stop room**: the song finishes, then both see that the room is closed.
3. **Rules Playground, as the friend — all must be denied:**
   - `update` your `rooms/{your uid}`; `create` `rooms/{your uid}/requests/{friend uid}_3`; `create` a request whose `song.id` is a private song.
   - `update` `publicPlaylists/{id}` with a changed `name`, with two songs added, or with `addedBy` naming someone else.
   - `update` `trendingDays/{today}` with a count raised by 2.
4. Still pending from earlier handoffs: the locked-screen test (15) and the Cloudinary eager transformation (14).

## How to run
- `npm run dev` (needs `.env.local`) · `npm run build` · `npm run test` (needs the `VITE_*` values, or the upload-route tests fail) · `npm run lint`

## Next phase
- None planned. Ideas offered to the owner: a "New from friends" row on Home, a sleep timer, lyrics.

## Continuation prompt
```text
You are continuing the Strum project in this repository.

1. Read AGENTS.md and follow it.
2. Read docs/README.md.
3. Read the latest handoff: docs/handoffs/18-phase-13-rooms.md
4. All planned phases are built. Work on the owner's next request. If it is a new feature, write a phase doc under docs/ first.

Before coding, confirm the repo state matches the handoff and list any owner actions from the handoff that are still pending. When the work is complete, follow the "Definition of done" in AGENTS.md: write the next handoff file, commit, and give me the next continuation prompt.
```
