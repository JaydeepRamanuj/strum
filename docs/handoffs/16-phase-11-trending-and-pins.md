# Handoff — Phase 11: Trending, Recently played and pinned playlists

**Date:** 2026-12-25
**Phase doc:** docs/phase-11-trending-and-pins.md
**Status:** Complete (rules and device checks need the owner)
**Last commit:** a2476e3 phase-11: tidy pin and Play all buttons on phones (this handoff is committed right after it)

## What was built
- **Shared play counts** — `src/features/stats/trending.ts` (day ids, summing, ranking), `trendingApi.ts` (`trendingDays/{Y-M-D}`), called from `usePlayCounting.ts` for public songs only. No user id is stored.
- **Trending page** — `src/features/stats/TrendingPage.tsx` at `/trending`: `TrendingTab` (everyone, 20 songs, last 7 days), `MyTopSongsTab` (was `TopSongsPage`), `RecentlyPlayedTab` (30 songs, from the existing `playStats`). `/top` redirects to `?tab=mine`. Sidebar item and Home link renamed.
- **Pinned playlists** — `src/features/discover/`: `pinApi.ts` (`users/{uid}.pinnedPlaylists`), `usePins.ts`, `usePinnedPlaylists.ts`, `pins.ts`, `DiscoverPlaylistCard.tsx` (pin button), `SidebarPinned.tsx`, `PinnedLibrarySection.tsx` (phones). Pin button also on `DiscoverPlaylistPage`.
- `SongRow` has a `trailing` text (e.g. "12 plays") that replaces the song length and also shows on phones.
- `firestore.rules`: new `trendingDays` block and `validTrendingPlay`.
- Tests: 343 passing (309 before).

## Acceptance criteria
- [x] Public plays are recorded for Trending, private ones aren't — `usePlayCounting.test.tsx`.
- [x] Everyone tab: at most 20, most played first, only public songs — `trending.test.ts`, `TrendingPage.test.tsx`.
- [x] My top songs as before; Recently played newest first with times — unit and page tests.
- [x] Pin, unpin, order, hidden when unshared, no button on own playlists — `pins.test.tsx`.
- [x] Browser check with fake data (Chromium, 320, 375 and 1280 px): no sideways scrolling or console errors.
- [x] `npm run lint`, `npm run test` and `vite build` pass.
- [ ] New rules accept and refuse the right writes — needs owner verification (below). They have not been run anywhere yet.
- [ ] Pins follow the account to a second device — needs owner verification.

## Deviations from plan
- None.

## Deferred / known issues
- One person looping a song can push it up Trending.
- `trendingDays` gains one small document a day and is never cleaned up by the app; old ones can be deleted in the console.
- Earlier plays aren't in Trending: counting starts once the rules are published and friends have reloaded the app.

## Owner action needed
1. **Publish `firestore.rules`** (Firebase console → Firestore Database → Rules → paste → Publish). Until then the Everyone tab shows "Couldn't load this list". My top songs, Recently played and pins work without it.
2. **Check the rules:**
   - Play a public song for 30 s → `trendingDays/{today, e.g. 2026-12-25}` has `counts.{songId}: 1`; play it again → 2.
   - Play a private song for 30 s → no change there.
   - In the Rules Playground as a friend, `update` with a count +2, with two songs changed, with a private song's id, or on a day from last week → **denied**.
3. Pin a friend's playlist on the computer and check it appears in Library → Playlists on the phone.
4. Still pending from handoff 15: the locked-screen test (10+ songs) and the Cloudinary eager transformation from handoff 14.

## How to run
- `npm run dev` (needs `.env.local`) · `npm run build` · `npm run test` (needs the `VITE_*` values, or two upload-route tests fail) · `npm run lint`

## Next phase
- Under discussion with the owner, not approved yet: **collaborative playlists**, then **listening rooms** (a creator plays a queue, friends listen along and request songs). Write a phase doc for each once the owner agrees the design.

## Continuation prompt
```text
You are continuing the Strum project in this repository.

1. Read AGENTS.md and follow it.
2. Read docs/README.md.
3. Read the latest handoff: docs/handoffs/16-phase-11-trending-and-pins.md
4. Agree the design of collaborative playlists with me, write a phase doc for it under docs/, then implement it. Listening rooms come after that, as their own phase.

Before coding, confirm the repo state matches the handoff and list any owner actions from the handoff that are still pending. When the phase is complete, follow the "Definition of done" in AGENTS.md: write the next handoff file, commit, and give me the next continuation prompt.
```
