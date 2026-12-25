# Phase 11 — Trending, Recently played and pinned playlists

**Goal:** show what the whole group is playing, and keep friends' playlists one click away.

## Owner decisions
- "Top songs" becomes **Trending**. It covers the **last 7 days**, everyone's plays, 20 songs.
- The user's own top songs stay as they were (10 songs, all time), now as a tab.
- A **Recently played** tab lists the user's own latest songs.
- A friend's shared playlist can be **pinned**. A pin follows the owner's changes; "Save to my
  playlists" still makes a separate copy.

## Approaches considered
| Shared play counts | Trade-off |
|---|---|
| **One document per day, holding a count per song (chosen)** | A week is 7 reads; no names stored. Everyone writes to the same document, which is fine for a small group (about one write a second). |
| One document per play | Could count listeners and remove repeats, but shows friends who played what, and reads grow with use. |
| A running total on each public song | Simple, but all-time only; can't answer "this week". |

Pins are a list of ids on the user's own document (`users/{uid}.pinnedPlaylists`), which its owner can
already write, rather than a subcollection that would need its own rules.

## Data
- `trendingDays/{Y-M-D}` (UTC, no zero padding: `2026-1-5`) →
  `{ counts: { [songId]: number }, lastSongId: string, updatedAt: timestamp }`.
  Each write adds exactly 1 to the song named in `lastSongId`, which must be public. Only today's and
  yesterday's documents can be written (yesterday covers a play that was saved offline or around midnight).
  No user id is stored.
- `users/{uid}.pinnedPlaylists?: string[]`, in the order pinned.
- Recently played reads the existing `playStats` by `lastPlayedAt`. Nothing new is stored.

## Behaviour
- A play is counted at the same moment as a Top songs play (30 s, or half of a short song). The user's
  own count is saved first and separately, so it still works if the shared one is refused.
- Private songs never count towards Trending. A song made private or deleted drops out of the list.
- Ties: the song played on the most recent day first, then by title.
- `/trending` (`?tab=mine`, `?tab=recent`); `/top` redirects to `/trending?tab=mine`.
- Pin button: on the cards in Discover → Playlists and on the shared playlist's page, for friends'
  playlists only. Pinned playlists show in a **Pinned** group above Playlists in the sidebar, and at
  the top of Library → Playlists on phones (there is no sidebar there).
- A pinned playlist that is no longer shared, or has no playable songs left, is hidden. The pin is
  kept, so it comes back if it is shared again.

## Known limits
- One person looping a song can push it up Trending.
- Counting starts when the new rules are published; earlier plays aren't included.
- Friends on an old version of the app don't add to Trending until they reload.

## Tasks
1. **Trending counts.** `stats/trending.ts` (`trendingDayIds(now)`, `sumTrendingDays(days)`,
   `resolveTrending(plays, publicSongs, limit = 20)`), `stats/trendingApi.ts` (`recordTrendingPlay`,
   `subscribeTrending`), `usePlayCounting` calls it for public songs; `firestore.rules`; data model in
   `docs/README.md`. Tests: day ids across a year end, summing, ties, limit, unshared songs, private
   songs not recorded, a refused shared count doesn't affect the personal one.
2. **Trending page.** `stats/TrendingPage.tsx` with a tab component each; recently played
   (`resolveRecent`, `formatTimeAgo`); route, redirect, navigation, Home link. Tests: tabs, redirect,
   ordering, time labels.
3. **Pins.** `discover/pinApi.ts`, `usePinnedIds`, `usePinnedPlaylists`, `PinButton`,
   `playlists/PinnedPlaylists.tsx` (sidebar and library versions). Tests: order, hidden when unshared,
   pin and unpin, no button on own playlists.
4. **Finish.** Browser check at 375 px and desktop, docs, handoff.

## Acceptance criteria
- Listening past the threshold to a public song adds 1 to today's shared count; a private song adds nothing.
- Everyone tab lists at most 20 songs, most played in the last 7 days first.
- My top songs behaves as before; Recently played lists the newest first with when it was played.
- Pinning shows the playlist in the sidebar (desktop) and Library → Playlists (phone) on every device
  the user signs in on; unpinning removes it.
- Rules: a write that adds more than 1, touches another song, names a private song or an old day is refused.
