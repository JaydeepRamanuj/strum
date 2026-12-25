# Phase 16 — Podcast extras: speed, downloads, search

**Goal:** listen to podcasts at your own pace, without a connection, and find them from Search.

The speed button and the search results are in `docs/design/studio-prototype.html` (approved by the owner).
Downloads have no screens there, so they look and work like song downloads.

## Decisions
### Speed
- 0.8, 1, 1.2, 1.5, 1.75 and 2×, from a button on Now Playing and in the desktop player bar. It shows only
  while an episode plays; songs and rooms always play at 1×.
- One speed for all podcasts, remembered on the device. Voices keep their pitch.
- **"Time left" stays in the episode's own time**, also at 2×. The same number is shown in lists, for
  episodes that aren't playing and on devices with another speed, so it shouldn't depend on it.
- Finishing (last 15 s) and the saves every 15 s are unchanged: the first goes by position, the second by
  the clock. At 2× up to 30 s of the episode can be lost if the app is killed; pausing, leaving and hiding
  the app still save at once.

### Downloads
- An episode (its menu) or a whole podcast (the podcast's menu), yours or a friend's. The file is the one
  that would be streamed: the original MP3 or M4A, Cloudinary's copy of anything else.
- They are listed in Library → Downloads, apart from the songs: "Play all" and "Shuffle" there are for songs.
- **Parts are never skipped silently.** Offline, songs jump to the next downloaded one; episodes don't.
  When the next part isn't downloaded, the app says so and waits for the connection. A part the user picks
  that isn't downloaded doesn't play, and the message says why.
- Playing a downloaded part queues the whole series, as on its page.
- **Deleted, or made private by its owner:** the downloaded copy stays and keeps playing until the user
  removes it, exactly as for songs. Its queue then holds only the downloaded parts, because the others no
  longer exist for the user.
- Titles, covers and part numbers of downloads follow the owner's edits.

### Search
- Search page: podcasts by title, by who made them, and by the titles of their episodes; the user's own and
  friends' shared ones. Quick search: by title, at most three.

## Approaches considered
| Where the speed is applied | Trade-off |
|---|---|
| **The store decides, the engine keeps it as the element's default rate (chosen)** | A new source resets the element to its default rate, so the speed survives loads, and one rule ("is this an episode, outside a room?") covers every way a song can follow an episode. |
| Set it again after every load | Easy to miss a case: the engine also swaps files by itself between songs. |

| How downloads are stored | Trade-off |
|---|---|
| **In the existing downloads store, as the `Song` the queue uses (chosen)** | The player, the marks and storage clean-up work as they are; existing downloads need no migration. Lists have to tell episodes from songs. |
| A store of their own | No mixing, but a second copy of the download queue, storage and clean-up. |

| The next part isn't downloaded, offline | Trade-off |
|---|---|
| **Say so and wait for the connection (chosen)** | Keeps the order, and a short loss of connection between parts mends itself. |
| Jump to the next downloaded part | Keeps sound going but skips a lesson. |

## Details settled while building
- Downloads are apart in the Downloads view: podcasts first, because a long list of songs would hide them.
- When the connection drops, the notice offers to play the downloads only if they are all songs. With
  episodes it opens the Downloads view, for the user to pick.
- While a new song or episode can't load yet, reports from the one before it are ignored. Otherwise its
  place would be saved for the wrong part.
- A song or episode that couldn't load offline is loaded when the user presses play back online (before,
  play carried on with the one loaded earlier).
- The next part is got ready 3 minutes of listening before the end, at any speed.

## Data
No new documents and no new rules. On the device: `strum.player.speed`, and episodes in `strum.downloads.{uid}`.

## Tasks
1. Player: speed in the store and engine, lock-screen rate, the button and its menu.
2. Downloads: the right file, offline behaviour, messages, saved details in step with the podcast.
3. Download actions and marks on a podcast's page; episodes in the Downloads view; offline notices.
4. Podcasts in Search and quick search.
5. Tests, preview, docs, handoff.

## Out of scope
- Transcripts, quizzes, outside podcast feeds. Downloading new parts of a series by itself.

## Acceptance criteria
- An episode plays at the chosen speed, also after a reload, a seek and in the next part; a song after it
  plays at 1×, and so does a room.
- An episode heard at 2× is marked as finished and its place is saved.
- The lock screen gets the real speed.
- A downloaded episode plays without a connection, from where it was left, in either format.
- Offline, a series doesn't jump over a part that isn't downloaded, and says so.
- A whole series downloads from its menu; what is already on the device isn't fetched again.
- Downloads of a deleted or private podcast can still be played and removed.
- Song downloads made before this phase still list, play and shuffle, without episodes mixed in.
- Search finds a podcast by title, person and episode title; quick search by title.
- No sideways scrolling at 320 px.
