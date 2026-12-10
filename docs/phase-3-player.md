# Phase 3 — Player

**Goal:** a reliable player with queue, shuffle, repeat, seeking, a persistent mini-player, a full now-playing view, and lock-screen/media-key controls.

---

## Design

The `<audio>` element lives **outside React** in a singleton `audioEngine`. The Zustand store is the source of truth for *what should* play; the engine reports *what is* playing. UI only reads the store, so route changes and re-renders never interrupt playback.

```
UI components ──actions──► playerStore (Zustand) ──commands──► audioEngine (HTMLAudioElement)
     ▲                            ▲                                   │
     └────────── state ───────────┴──────────── events ───────────────┘
                                       (timeupdate, ended, error, waiting, playing)
```

## Tasks

### 3.1 Audio engine
`src/features/player/audioEngine.ts`
- Single `new Audio()`, `preload = 'auto'`, `crossOrigin = 'anonymous'`. It is the only audio element.
- `load(track, startAt)`, `setNext(track)`, `play()`, `pause()`, `seek(sec)`, `setVolume(v)`. A track is `{ id, url, mp3 }` (changed in phase 10).
- Emits events to the store (including `waiting` and `stalled`); throttles `timeupdate` to ~4 Hz.
- Handles `play()` promise rejection (autoplay policy) → sets `isPlaying=false` and shows "Tap to play".
- On `error`: the engine reports the `MediaError` code; the **store** recovers (changed after launch, see below).
  - Retries reload the song **at the same position** and keep playing (a bare `audio.load()` would pause and rewind silently).
  - A song that already played gets retries with growing waits (1 s … 30 s, ~1 min total), and an immediate retry when the `online` event fires. If all fail it **stops** with "Lost the connection. Press play to try again." (play reloads it where it was), instead of skipping a song that works.
  - A song **the user picked** that never started gets 2 retries, then is skipped with a toast. A song reached because the previous one ended gets the long budget (as does the one after it, if it is skipped), because the phone is probably locked. A decode error (broken file) is skipped right away.
  - Offline with a streamed song (mid-song or when the next song starts): wait for the connection, then carry on where it was. Explicit plays while offline keep the phase 9 behaviour.
  - Why: playback stopped for good on phones with a locked screen when the network blipped (Wi-Fi sleep / handover).
- **Stall watchdog:** if the player should be playing but has been silent for 12 s (`waiting`, `stalled`, or a load that never reports `playing`), it is treated as a network error and goes through the recovery above, at the same position. `playing`, a moving position, pause and a new load disarm it.
- **Coming back:** when the app becomes visible or the `online` event fires and the player should be playing but is stuck (waiting for the connection, a retry pending, or stalled), it reloads at once. Background timers are throttled or frozen on phones, so this can't be left to them.
- **Play while offline** part-way through a song keeps the position and waits for the connection.

#### Song changes without a gap (phase 10)
Playback used to stop after a few songs on locked phones, at the moment one song ended and the next should start. Preloading the next song into memory (handoff 14) was not enough: the element still stopped at each switch. Now:
1. **Warm the transcode** (`nextTrack.ts`): when a song starts, a 2-byte CORS `Range` request for the next song's `streamUrl` makes Cloudinary create the 128 kbps copy early. Skipped for downloaded songs and while offline.
2. **Next song to the engine:** from the middle of a song (or 60 s before its end, whichever comes first) the store calls `audioEngine.setNext(track)` (a downloaded song's copy is read from the device). The engine downloads it whole. The store clears or replaces it when the queue, order or repeat setting changes. Under repeat one, the next song is the song itself.
3. **Continuous stream** (`mseStream.ts`, Android/desktop): the next song is appended to the same Media Source as the current one, so the element never stops; crossing into it is reported as `advanced` and the store only updates the current song. See `docs/phase-10-continuous-stream.md`.
4. **Fallback** (iPhone, non-MP3 originals): the engine keeps the next song in memory and swaps the element's `src` when the song ends (also reported as `advanced`). If the next song isn't ready, the engine reports `ended` and the store loads it as before.

Skipping songs wastes the downloaded next song's bandwidth (about 1 MB a minute of audio at 128 kbps, more with `original` quality).

### 3.2 Player store
`src/features/player/playerStore.ts`
```ts
state: {
  queue: Song[]            // current play order
  originalQueue: Song[]    // pre-shuffle order
  index: number
  isPlaying: boolean
  isBuffering: boolean
  positionSec: number
  durationSec: number
  volume: number           // 0–1, persisted in localStorage
  muted: boolean
  shuffle: boolean
  repeat: 'off' | 'all' | 'one'
  source: { type: 'library' | 'playlist' | 'search', id?: string, name: string }
}
actions:
  playList(songs, startIndex, source)
  togglePlay(), next(), prev(), seek(sec)
  playNext(song), addToQueue(song), removeFromQueue(i), moveInQueue(from, to), clearQueue()
  toggleShuffle(), cycleRepeat(), setVolume(v), toggleMute()
```
Rules:
- `prev()` restarts the current song if position > 3 s, else goes to previous.
- Shuffle: Fisher–Yates on the remaining songs, current song stays first; turning off restores original order at the current song.
- Repeat one: replay on `ended`. Repeat all: wrap to 0. Off: stop at end of queue; pressing play then starts again from the first song (changed after launch: it used to replay the last one). If songs were added after the end, play carries on with those.

### 3.3 Resume where you left off
- Debounced (every 10 s and on `pagehide`) save of `{songIds, index, positionSec}` to `localStorage` and to `users/{uid}.lastQueue` (so it resumes across devices).
- On app load: restore queue paused at saved position.

### 3.4 Media Session API
- `navigator.mediaSession.metadata = new MediaMetadata({ title, artist, album, artwork: [96, 256, 512 px Cloudinary cover URLs] })`.
- Action handlers: `play`, `pause`, `previoustrack`, `nexttrack`, `seekto`, `seekbackward`, `seekforward`.
- `setPositionState()` on time updates so the lock-screen scrubber is correct.
- Gives lock-screen controls on Android, media keys + OS overlay on desktop, Control Center on iOS.

### 3.5 Keyboard shortcuts (desktop)
`Space` play/pause · `←/→` seek ±10 s · `Shift+←/→` prev/next · `↑/↓` volume · `M` mute · `S` shuffle · `R` repeat. Ignored while typing in inputs.

### 3.6 UI components
- **MiniPlayer / PlayerBar** (always visible when a queue exists)
  - Desktop bar: cover, title/artist, prev / play-pause / next, shuffle, repeat, seek bar with times, volume slider, queue button.
  - Mobile mini: cover, title/artist, play-pause, thin progress line; tap opens Now Playing; swipe up also opens.
- **NowPlaying** (`/now-playing` on mobile, side panel on desktop): large cover, title/artist/album, seek bar, all controls, "Playing from <source>".
- **QueuePanel:** "Now playing", "Next up" list with drag reorder (`@dnd-kit`), remove, clear. Desktop: right-hand panel; the page shrinks by the panel width (`md:pr-96` on the layout) so nothing is hidden behind it. Mobile: bottom sheet with a backdrop (tap to close), opened from Now Playing — which renders its own `QueuePanel` because that route is outside `AppLayout`, and closes it on leave.
- **SeekBar:** pointer-drag with preview time, doesn't fight `timeupdate` while dragging; shows buffered range.
- Visual "now playing" indicator (animated bars) on the active row in any song list.
- Wire library row actions from Phase 2: Play, Play next, Add to queue. Double-click / tap a row = play library from that song.

### 3.7 Streaming URL
Use `streamUrl(publicId)` (128 kbps MP3 transcode, cached by Cloudinary after first request) unless decision #5 chose original. First play of a song may take slightly longer while Cloudinary transcodes. To make that rare, the upload preset should create it at upload time (eager transformation, see [00-what-you-need-to-provide.md](00-what-you-need-to-provide.md)); the player also warms the next song's copy.

---

## Acceptance criteria
- [ ] Play a song from the library; navigating between pages never interrupts audio.
- [ ] Next/prev/seek/shuffle/repeat behave as specified; queue reorder works.
- [ ] Lock-screen and headphone/media-key controls work on Android Chrome and desktop.
- [ ] Reload the page → queue and position restored (paused).
- [ ] A broken/missing file shows a toast and skips instead of freezing.
- [ ] Store logic (shuffle, repeat, prev rules, queue ops) covered by unit tests.

## You provide
- Nothing new. Testing on your phone(s) and reporting any lock-screen issues.
