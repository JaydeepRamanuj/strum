# Phase 15 — Podcasts

**Goal:** a place for audio to learn from. Users upload a **series** (parts that build on each other)
or a **single episode**, keep it private or share it, and pick up where they stopped.

The screens are in `docs/design/studio-prototype.html` → Pages → "New: podcasts" (approved by the owner,
25 Dec 2026).

## Owner decisions
- Any user can upload podcasts. They are private until shared, like songs.
- A series **recommends** its order: parts play one after the other, and skipping ahead shows which part
  comes first. Nothing is locked. A single episode has no order and stops at its end.
- Podcasts are separate from songs: not in the song library, Trending, Top songs, playlists or rooms.

## Approaches considered
| Where podcasts live | Trade-off |
|---|---|
| **Their own documents, reusing the uploader and the player (chosen)** | New screens and rules, but songs stay clean and a series is one thing with one order. |
| Playlists marked as "series" | Less to build, but every episode is then a song: in the library, shuffled, in Trending and Top songs. "Part 1" of two series would also clash in the duplicate check. |
| Following outside podcast feeds | Most feeds can't be read from a browser without a server. |

| How episodes are stored | Trade-off |
|---|---|
| **A list inside the podcast's document (chosen)** | Order, sharing and edits change in one write; one read shows a whole series. Limits a series to 100 parts. |
| One document per episode | No limit, but reordering and sharing touch many documents, and rules lookups are capped per batch. |

| How episodes stream | Trade-off |
|---|---|
| **The browser streams the file as needed (chosen)** | Resuming at minute 19 starts at once and only downloads what is heard. A short gap between parts. |
| The continuous stream songs use | No gap, but a song is downloaded from its start, so resuming an episode would first download everything before it. |

## Data
```
users/{uid}/podcasts/{podcastId}
  kind: 'series' | 'single'
  title: string (1–100), description: string | null (≤500)
  coverPublicId, coverUrl: string | null
  episodes: Episode[] (≤100)          ← in order; a single has one
  deletedEpisodes: Episode[]          ← deleted parts, until restored or removed for good; `index` is the old place
  isPublic: boolean, deleted: boolean
  createdAt, updatedAt: timestamp

Episode: { id, title, description, durationSec, cloudinaryPublicId, audioUrl, format, bytes, wave }
  wave: string | null                 ← waveform, read from the MP3 at upload (src/features/player/waveform.ts)

publicPodcasts/{podcastId}            ← same id; the copy friends see
  ownerUid, ownerName, kind, title, description, coverPublicId, coverUrl, episodes   ← equal to the private one
  sharedAt, updatedAt: timestamp

users/{uid}/podcastProgress/{podcastId}   ← only this user sees it; also for friends' podcasts
  lastEpisodeId: string
  episodes: { [episodeId]: { positionSec: number, done: boolean } }
  updatedAt: timestamp
```

## Rules
- Only the owner reads and writes their podcasts and progress.
- Friends read `publicPodcasts`. The owner writes it, only while their own podcast is public and not
  deleted and has the same title, description, kind, cover and episodes after the batch.

## Playing
- Shuffle and repeat are ignored while an episode plays, and are as they were when songs play again.
- **Files:** MP3 and M4A play from the original upload. Other formats use Cloudinary's MP3 copy, which for
  files over 40 MB exists only if it was made at upload (the eager transformation in the preset).
- An episode that can't be played stops with a message. It isn't skipped, which would break the order.
- **Saved place:** on pause, when the episode changes, when the app is hidden, and every 15 s. An
  episode is finished in its last 15 s, or when marked as finished.
- Previous goes to the previous part and never rewinds an episode to its start by accident. New: back
  and forward 15 s.

## Details settled while building
- "Play next" on a song during a series plays it right after the current part; the parts stay in order.
- Editing a series updates the queue of whoever is playing it, around the current part.
- The upload carries on while the user moves around the app; if a file fails, only that one is sent again.
- The prototype's speed button isn't in the app yet (phase 16).

## Tasks
1. Types, progress logic (what to continue, what comes first), data API, rules, data model.
2. Player: start at a saved place, no shuffle or repeat, streaming, errors, queue panel, controls.
3. Saving progress; restoring an episode in the saved queue.
4. Pages: Podcasts, a podcast, and the tabs in Library and Discover; "Continue listening" on Home.
5. Upload: a new podcast, more parts for a series.
6. Editing: details, a part, reorder, share, delete and restore (Settings → Deleted files).
7. Preview data, tests, docs, handoff.

## Out of scope (phase 16)
- Playback speed, offline downloads, and finding podcasts in Search and quick search.
- Transcripts, quizzes, outside podcast feeds.

## Acceptance criteria
- A series of several files uploads in the order of the numbers in the file names; the order, titles and
  descriptions can be changed before and after uploading.
- A file over the upload limit is refused before anything uploads, with what to do about it.
- If one file fails, retrying uploads only that file.
- Parts play in order even with shuffle on; a single episode stops at its end.
- Playing something else and coming back continues at the same place, also on another device.
- Skipping ahead offers the earlier part.
- Friends see a shared podcast in Discover, with parts added later; not a private or deleted one.
- Podcasts don't appear in songs, Trending, Top songs, playlists or rooms.
- Deleted podcasts and parts can be restored in Settings.
- No sideways scrolling at 320 px.
