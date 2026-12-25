# Phase 13 — Rooms

**Goal:** listen together. A creator plays a queue in a room; friends join, hear the same song at the
same point, and request songs.

## Owner decisions
- Anyone allowed into Strum can join any room. Listeners can't change the music; they can request songs.
- The creator starts and stops the room, queues, reorders, removes and skips songs, and accepts or
  declines requests. Accepted songs go to the end of the queue.
- Rooms have details: name, genre, description, and usual active times. The times are information only.
- **When the creator stops the room, the current song plays to its end, then listeners are told the
  room is closed.**
- If the creator's app closes or loses its connection, the queue plays on until it runs out, then the
  room closes. Requests wait until the creator is back.
- One room per person. It stays there between sessions.

## Approaches considered
| How listeners stay together | Trade-off |
|---|---|
| **A shared timeline: the queue and the time it started (chosen)** | Every app works out the current song and position itself. Few writes, and it carries on without the creator. |
| The creator's app keeps announcing its position | Follows the creator exactly, but writes all the time and stops when their phone does. |
| One shared audio stream | Perfect sync, but needs a server. |

## Data
```
rooms/{ownerUid}                      ← one per person; the id is the owner's uid
  ownerUid, ownerName: string
  name: string (1–60), genre: string (≤40), description: string | null (≤300)
  activeTimes: string (≤100)          ← e.g. "Fri–Sun, 10 pm–1 am"; not enforced
  songs: RoomSong[] (≤100)            ← current song first, then up next; played songs are dropped on each write
  startedAtMs: number | null          ← server time at which songs[0] started; null = not started
  closing: boolean                    ← stopped: songs holds only the current song
  createdAt, updatedAt: timestamp

rooms/{ownerUid}/requests/{uid}_{0|1|2}   ← the id has three slots per person, so nobody can have more waiting
  uid, name, song: RoomSong, createdAt

rooms/{ownerUid}/listeners/{uid}      ← refreshed every 90 s while listening; older than 200 s = gone
  name, seenAt

users/{uid}.clockAt: timestamp        ← written to compare this device's clock with the server's
```
`RoomSong` is a copy of what is needed to play the song (title, artist, cover, stream id, length, who
shared it, who requested it), so a song that is made private during a session still plays to the end.

A room is **live** while `startedAtMs` is set and the queue hasn't run out. Nothing is written when it
runs out: every app sees that for itself.

## Player in a room
- The player store has a room mode (`roomId`). Previous, next, seek, shuffle, repeat and queue edits do
  nothing there. Pause works for the listener alone; play jumps back to where the room is.
- Playing anything else leaves the room. Leaving, or the room closing, brings back the listener's own
  queue, paused. The room's queue is never saved as theirs.
- Every 5 s, and on every change to the room, the app compares the player with the timeline. A song that
  is just ending is left to finish; a difference over 2.5 s is corrected by seeking.
- Plays in a room count for top songs, recently played and Trending like any other play.

## Changes after launch (2026-12-25)
- **Fix: "Your room is closed" right after pressing Start.** Starting joins the room in the same click,
  while the save is still on its way, so the database first reports the room as not started. The
  session took that for the room being closed. `joinRoom(…, { starting: true })` now ignores versions
  of the room older than the start being saved.
- **Restart room.** While a stopped room plays its last song, the creator sees **Restart room**. The
  song carries on and the songs that were waiting go back in the queue. They are remembered on the
  device that stopped the room, until the app is reloaded; without them the room reopens with just the
  current song.
- **Adding from playlists.** The song picker has **Songs** and **Playlists** tabs. When adding, opening
  a playlist ticks all its songs; any can be unticked, and more picked from other places, before adding.
  When requesting (three at most), opening a playlist ticks nothing.

## Tasks
1. `roomTimeline.ts` (position, skip, stop, queue edits) and `serverClock.ts`, with tests.
2. Room mode in `playerStore`, controls and queue panel, with tests.
3. `roomApi.ts`, rules, data model.
4. `roomSession.ts` (join, follow, leave, closed) with tests.
5. Rooms list, room page, details form, song picker, requests, "Room closed" message, navigation.
6. Browser check, docs, handoff.

## Known limits
- Listeners are within a second or two of each other, not exact.
- Every listener streams their own copy: about 1 MB a minute each from the Cloudinary allowance.
- Reloading the app leaves the room; join again from the Rooms tab.
- A very slow connection can put a listener behind; the app catches up at the next check.

## Acceptance criteria
- Joining starts the current song at the room's position.
- Skip, reorder, add and remove reach listeners; a listener has no way to change the music.
- Stopping lets the current song finish for everyone, then shows that the room is closed.
- The room carries on when the creator closes the app, until the queue runs out.
- At most three requests waiting per person; accepting adds the song to the end of the queue.
- Rules refuse: changing someone else's room, accepting on someone else's room, a fourth request, a
  request for a private song, a request or presence entry under someone else's uid.
