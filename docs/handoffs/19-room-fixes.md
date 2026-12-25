# Handoff — Room fixes: start, restart, playlists

**Date:** 2026-12-25
**Phase doc:** docs/phase-13-rooms.md (section "Changes after launch")
**Status:** Complete (real-device check needs the owner)
**Last commit:** 3d2af8c phase-13: fix rooms closing on start, add restart and whole-playlist import (this handoff is committed right after it)

## What was built
- **Fix:** pressing Start showed "Your room is closed" at once. The app joins before the start is saved, and took the old, not-started room for a closed one. `roomSession.ts` now ignores versions older than the start (`joinRoom(…, { starting: true })`). If saving the start fails, the user leaves the room and sees only the error.
- **Restart room** while a stopped room's last song plays: `reopenSession` in `roomTimeline.ts`, `stoppedQueue.ts` remembers the songs that were waiting, button in `RoomPage.tsx`.
- **Playlists tab** in `SongPickerDialog.tsx`, replacing the "All songs" dropdown. When adding, opening a playlist ticks all its songs.

## Acceptance criteria
- [x] Starting a room keeps playing while the save is on its way — a test that failed before the fix with the owner's exact message; also in Chromium with a 1.5 s save.
- [x] Restart keeps the current song and brings back the queue; refused once the song has ended — tests, and Chromium.
- [x] A whole playlist can be added, less the unticked songs — tests, and Chromium at 375 px (no sideways scrolling).
- [x] `npm run lint`, `npm run build`, `npm run test` pass.
- [ ] On the live site with real Firestore — needs owner verification: start a room with one song, then stop and restart it; add a playlist.

## Deviations from plan
- None. The additions are written into docs/phase-13-rooms.md.

## Deferred / known issues
- The songs that were waiting come back on restart only on the device that stopped the room, and not after a reload.

## Owner action needed
- No new rules to publish. Merge and deploy, then do the check above.
- Still pending: the two-account, Rules Playground and phone checks from handoff 18, the locked-screen test (15) and the Cloudinary eager transformation (14).

## How to run
- `npm run dev` (needs `.env.local`) · `npm run build` · `npm run test` (needs the `VITE_*` values) · `npm run lint`

## Next phase
- None planned. Ideas: a "New from friends" row on Home, a sleep timer, lyrics.

## Continuation prompt
```text
You are continuing the Strum project in this repository.

1. Read AGENTS.md and follow it.
2. Read docs/README.md.
3. Read the latest handoff: docs/handoffs/19-room-fixes.md
4. All planned phases are built. Work on the owner's next request. If it is a new feature, write a phase doc under docs/ first.

Before coding, confirm the repo state matches the handoff and list any owner actions from the handoff that are still pending. When the work is complete, follow the "Definition of done" in AGENTS.md: write the next handoff file, commit, and give me the next continuation prompt.
```
