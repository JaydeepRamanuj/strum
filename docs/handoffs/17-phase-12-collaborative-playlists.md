# Handoff — Phase 12: Collaborative playlists

**Date:** 2026-12-25
**Phase doc:** docs/phase-12-collaborative-playlists.md
**Status:** Complete (rules need the owner)
**Last commit:** a13bfc9 phase-12: let friends add songs to a public playlist

## What was built
- `playlistApi.ts`: `setCollaborative`, `contributeSongs`, `removeContribution`. A friend's change writes the owner's playlist and the public copy in one batch, one song per batch.
- Owner: "Let friends add songs" / "Stop friends adding songs" in the playlist menu (public playlists only), a badge and "Added by …" on the playlist page.
- Friends: **Add songs** and **Remove from playlist** (own additions only) on `/discover/playlist/:id`; friends' collaborative playlists are listed in every "Add to playlist" dialog.
- `firestore.rules`: `validContribution`, `playlistMatches` (was `ownPlaylistMatches`), `publicCopyMatches`.

## Acceptance criteria
- [x] Only offered when the owner turned it on; remove only on own additions; private songs are made public after confirming — `DiscoverPlaylistPage.test.tsx`.
- [x] Both documents get the same change — `playlistApi.test.ts`.
- [x] Screens at 375 px with fake data.
- [ ] Rules — needs owner verification (steps in handoff 18). They have not been run anywhere yet.

## Deviations from plan
- None.

## Deferred / known issues
- If two friends add the same song at the same moment, the second gets an error.
- If the owner reorders at the same moment a friend adds a song, that addition can be lost.

## Owner action needed
- See handoff 18, which covers phases 11 to 13.

## How to run
- See handoff 18.

## Next phase
- Phase 13 — Rooms, docs/phase-13-rooms.md (done, see handoff 18).

## Continuation prompt
See handoff 18.
