# Strum — Project Plan

A private music player for a small group of friends. Each user signs in, uploads their own songs, organises them into playlists and folders, and plays them in the browser (installable as a PWA on phones). Users can choose to share single songs with the other friends through **Discover**.

**There is no backend server.** The client talks directly to:

| Service | Used for |
|---|---|
| **Firebase Auth** | Google sign-in |
| **Cloud Firestore** | Song metadata, playlists, folders, allowlist |
| **Firebase Hosting** | Serving the built static app (not a server) |
| **Cloudinary (free)** | Storing and streaming audio files and cover art |

Every user's library is **private by default**. The sharing features are **public songs** and **public playlists**: an owner can make a song public, and then every allowed user can find it in **Discover**, play it, queue it and add it to their own playlists. A public playlist can hold only public songs. Only the owner can edit, delete or unshare it, unless they let friends add songs to a playlist. Discover shows the owner's display name (never their email).

Users can also upload **podcasts** to learn from: a series, whose parts are meant to be heard in order, or a single episode. They are private until shared, and kept apart from songs.

Playlists can be made public too (see [phase-8-public-playlists-discover.md](phase-8-public-playlists-discover.md)); Discover lists public songs, playlists and artists. Other social features (likes, comments, friends' activity) are **out of scope**.

---

## Documents

| File | What it covers |
|---|---|
| [00-what-you-need-to-provide.md](00-what-you-need-to-provide.md) | Accounts, keys and decisions I need from you |
| [phase-0-setup.md](phase-0-setup.md) | Project scaffold, tooling, Firebase + Cloudinary configuration |
| [phase-1-auth.md](phase-1-auth.md) | Google login, friends allowlist, Firestore security rules |
| [phase-2-upload.md](phase-2-upload.md) | Metadata extraction, Cloudinary upload, song library |
| [phase-3-player.md](phase-3-player.md) | Audio engine, queue, mini-player, now-playing, lock-screen controls |
| [phase-4-playlists-folders.md](phase-4-playlists-folders.md) | Playlists, folders, reordering, search |
| [phase-5-pwa-deploy.md](phase-5-pwa-deploy.md) | PWA install, polish, deployment |
| [phase-6-duplicates-and-song-editing.md](phase-6-duplicates-and-song-editing.md) | One public copy per song; admins can edit any public song |
| [phase-7-top-songs.md](phase-7-top-songs.md) | Play counts and the Top songs page |
| [phase-8-public-playlists-discover.md](phase-8-public-playlists-discover.md) | Public playlists; Discover tabs for playlists and artists |
| [phase-9-offline-downloads.md](phase-9-offline-downloads.md) | Download songs to the device and play them offline |
| [phase-10-continuous-stream.md](phase-10-continuous-stream.md) | No gap between songs (one continuous stream); app version in Settings |
| [phase-11-trending-and-pins.md](phase-11-trending-and-pins.md) | Trending (everyone's plays), Recently played, pinned playlists |
| [phase-12-collaborative-playlists.md](phase-12-collaborative-playlists.md) | Friends can add songs to a public playlist |
| [phase-13-rooms.md](phase-13-rooms.md) | Rooms: listen together, with requests |
| [phase-14-studio-redesign.md](phase-14-studio-redesign.md) | The Studio design on every page, with themes |
| [phase-15-podcasts.md](phase-15-podcasts.md) | Podcasts: series in order and single episodes, with saved progress |
| [phase-16-podcast-extras.md](phase-16-podcast-extras.md) | Podcasts: playback speed, offline downloads, search |
| [design/](design/preview/README.md) | The approved prototype, and a way to run the app with sample data |

Phases are sequential; each one ends with a working, testable app.

---

## Architecture

```
┌────────────────────────────────────────┐
│        Strum client (React PWA)        │
│                                        │
│  UI (routes/screens)                   │
│   ├─ Player store (Zustand) ── <audio> │
│   ├─ Data hooks (Firestore listeners)  │
│   └─ Upload queue                      │
└──────┬─────────────────────┬───────────┘
       │                     │
       ▼                     ▼
  Firebase               Cloudinary
  • Auth (Google)        • Unsigned upload preset
  • Firestore            • strum/songs/<uid>/…  (audio, resource_type=video)
  • Hosting              • strum/covers/<uid>/… (images)
                         • Streams audio via CDN (range requests → seeking)
```

### Tech stack

| Concern | Choice | Why |
|---|---|---|
| Build | Vite 8 + React 19 + TypeScript 6 | Fast, simple, static output (TS pinned to ~6.0 because typescript-eslint does not support TS 7 yet) |
| Styling | Tailwind CSS 4 (CSS-first `@theme` tokens in `src/index.css`) | One set of colour tokens for every page |
| Font | Geist (`@fontsource-variable/geist`, Latin alphabets) | Served with the app, so it works offline; other scripts use the device's fonts |
| Themes | 13 palettes plus "From the cover", in `src/features/theme/`; saved on the device | A palette is one entry in `palettes.ts`; components never name a colour |
| Waveforms | Read from the loudness in each MP3 frame as a song downloads (`src/features/player/waveform.ts`); kept on the device | No extra data or rules; a plain bar until the song has downloaded once |
| Routing | React Router | Standard |
| Player / UI state | Zustand | Tiny, works outside React render cycle (needed for audio) |
| Server data | Firestore `onSnapshot` + small custom hooks | Live updates across devices, offline cache |
| Metadata | `music-metadata` (browser build) | Reads ID3/MP4 tags + embedded cover art client-side |
| Drag & drop | `@dnd-kit` | Playlist reordering |
| PWA | `vite-plugin-pwa` | Manifest + service worker |
| Icons | `lucide-react` | Clean icon set |

---

## Data model (Firestore)

All user data lives **under the user's own document**, which makes security rules trivial and keeps libraries private. The exceptions are top-level copies of what owners chose to share (`publicSongs`, `publicPlaylists`, `publicPodcasts`), and rooms and Trending.

```
allowedUsers/{email}                  ← added by you in the app/console, or by a friend redeeming an invite
  addedAt: timestamp
  note?: string                       ← e.g. "Rahul"
  inviteCode?: string                 ← set when the friend joined with an invite

admins/{email}                        ← added once by hand in the console (the owner)
  addedAt: timestamp

invites/{code}                        ← the code (12 characters) is the document id
  createdBy: string                   ← admin's email
  createdAt: timestamp
  expiresAt: timestamp
  maxUses: number                     ← 1–50
  uses: number                        ← +1 for each friend who joins with it
  note: string                        ← e.g. "Rahul", up to 100 characters

users/{uid}
  displayName: string
  email: string
  photoURL: string | null
  createdAt: timestamp
  lastQueue?: { songIds: string[], index: number, positionSec: number }   ← resume playback
  clockAt?: timestamp                 ← written to compare the device's clock with the server's (rooms)
  pinnedPlaylists?: string[]          ← ids of friends' publicPlaylists pinned to the sidebar, in pin order

users/{uid}/songs/{songId}
  title: string
  artist: string
  album: string | null
  durationSec: number
  cloudinaryPublicId: string
  audioUrl: string                    ← secure_url from Cloudinary
  format: string                      ← mp3, m4a, …
  bytes: number
  coverPublicId: string | null
  coverUrl: string | null
  searchKeywords: string[]            ← lowercase tokens from title/artist/album
  deleted: boolean                    ← soft delete (see phase 2)
  isPublic?: boolean                  ← shared in Discover (missing = false); see publicSongs
  dupKey?: string | null              ← the publicKeys claim this song holds while public; null/missing = none
  createdAt: timestamp

publicSongs/{songId}                  ← same id as the owner's private song
  ownerUid: string                    ← only this user can write or delete it
  ownerName: string                   ← owner's display name when shared ("A friend" if none), ≤ 100
  title, artist, album, durationSec, cloudinaryPublicId, audioUrl, format, bytes,
  coverPublicId, coverUrl, searchKeywords, createdAt   ← copied from the private song
  dupKey: string                      ← normalised title+artist (src/lib/songKey.ts); equals the claim id below
  sharedAt: timestamp                 ← set when made public; Discover sorts by it

publicKeys/{dupKey}                   ← "this song is already public": one doc per title+artist
  songId: string                      ← the public song that holds it
  ownerUid: string
  createdAt: timestamp

users/{uid}/playlists/{playlistId}
  name: string
  description: string | null
  coverUrl: string | null             ← custom, else derived from first songs
  folderId: string | null
  songIds: string[]                   ← ordered
  isPublic?: boolean                  ← shared in Discover (missing = false); see publicPlaylists
  collaborative?: boolean             ← friends can add songs (only while public)
  addedBy?: { [songId]: { uid, name } } ← who added a song, for songs friends added
  lastSongId?: string                 ← the song a friend's last write added or removed (the rules check it)
  createdAt, updatedAt: timestamp

publicPlaylists/{playlistId}          ← same id as the owner's private playlist
  ownerUid: string                    ← only this user can write or delete it
  ownerName: string                   ← owner's display name when shared, ≤ 100
  name, description, coverUrl, songIds, collaborative, addedBy   ← always equal to the private playlist (the rules check this)
  sharedAt: timestamp                 ← Discover sorts by it
  updatedAt: timestamp

users/{uid}/playStats/{songId}        ← Top songs; songId may be a friend's public song
  count: number                       ← +1 each time the song is listened to for 30 s (or half of a short song)
  lastPlayedAt: timestamp             ← breaks ties between equal counts; Recently played sorts by it

trendingDays/{Y-M-D}                  ← everyone's plays of public songs that UTC day, e.g. 2026-1-5
  counts: { [songId]: number }        ← +1 per counted play
  lastSongId: string                  ← the song the last write added to (the rules check it)
  updatedAt: timestamp

rooms/{ownerUid}                      ← one per person; the id is the owner's uid
  ownerUid, ownerName: string
  name: string, genre: string, description: string | null
  activeTimes: string                 ← e.g. "Fri–Sun, 10 pm–1 am"; information only
  songs: RoomSong[]                   ← current song first, then up next (≤ 100); copies, see src/types/room.ts
  startedAtMs: number | null          ← server time at which songs[0] started; null = not started
  closing: boolean                    ← stopped: only the current song is left
  createdAt, updatedAt: timestamp

rooms/{ownerUid}/requests/{uid}_{0-2} ← songs listeners asked for, at most three each
  uid, name: string, song: RoomSong, createdAt: timestamp

rooms/{ownerUid}/listeners/{uid}      ← refreshed every 90 s while listening
  name: string, seenAt: timestamp

users/{uid}/podcasts/{podcastId}
  kind: 'series' | 'single'
  title: string (1–100), description: string | null (≤ 500)
  coverPublicId, coverUrl: string | null
  episodes: Episode[]                 ← in listening order (1–100; a single has one), see src/types/podcast.ts
  deletedEpisodes: Episode[]          ← deleted parts, each with its old `index`
  isPublic: boolean                   ← shared in Discover; see publicPodcasts
  deleted: boolean                    ← soft delete, as for songs
  createdAt, updatedAt: timestamp

publicPodcasts/{podcastId}            ← same id as the owner's podcast
  ownerUid: string                    ← only this user can write or delete it
  ownerName: string                   ← owner's display name when shared, ≤ 100
  kind, title, description, coverPublicId, coverUrl, episodes   ← always equal to the private one (the rules check this)
  sharedAt: timestamp                 ← Discover sorts by it
  updatedAt: timestamp

users/{uid}/podcastProgress/{podcastId}   ← how far the user is; podcastId may be a friend's
  lastEpisodeId: string | null        ← what "Continue" starts from
  episodes: { [episodeId]: { positionSec, done } }
  updatedAt: timestamp                ← "Continue listening" sorts by it

users/{uid}/folders/{folderId}
  name: string
  parentId: string | null             ← allows nested folders
  order: number
  createdAt: timestamp
```

**Public playlists.** Making a playlist public sets `isPublic: true` on the private playlist and creates `publicPlaylists/{id}` **in one batch**; every later change (rename, description, add, remove, reorder) writes both documents in one batch, and the rules refuse a public copy whose name, description or `songIds` differ from the private playlist after the batch. Rules can't check that each song is public, so the app guarantees it:

- **Making it public:** public songs stay. A private song of yours that is already in Discover as another copy (same title and artist, see the duplicate rule above) is **replaced in the playlist** by that public song. Any other private song is made public after you confirm. Ids that no longer resolve (deleted, or made private by a friend) are removed.
- **Adding songs** to a public playlist goes through the same check and confirmation.
- **A song in one of your public playlists can't be made private** (the app says which playlist). Soft-deleting a song removes it from your playlists, public ones and their copies included.
- **Discover** shows a public playlist's songs by looking them up in `publicSongs`, so a friend's song that stopped being public is hidden. A playlist with no public songs left isn't listed. Viewers can play it, queue its songs, or **Save to my playlists** (a private copy that keeps the same song ids).
- **Artists** in Discover aren't stored: they are grouped in the browser from the public songs' artist tags (split on commas, `;`, `feat.`, `ft.`; not on `&`).

**Top songs.** The player counts a play once per song load after 30 seconds of real listening (half the song if it is shorter than a minute); seeking adds nothing. The count is written with `increment(1)` to `users/{uid}/playStats/{songId}`; the rules only allow +1 per write and only for the owner. **Trending → My top songs** (`/trending?tab=mine`) reads the 25 highest counts, drops songs that were deleted or made private, and shows the first 10. **Recently played** (`/trending?tab=recent`) reads the same documents by `lastPlayedAt`. These stats are never shared.

**Trending.** A counted play of a *public* song also adds 1 to that song in `trendingDays/{today}`. The Trending page adds up the last 7 days (7 documents) and shows the 20 most played songs that are still public. Only totals are stored, never who played a song. The rules allow exactly +1, for a public song, on today's or yesterday's document. See [phase-11-trending-and-pins.md](phase-11-trending-and-pins.md).

**Collaborative playlists.** The owner of a public playlist can let friends add songs. A friend then writes the owner's private playlist and the public copy in one batch; the rules only let them add one public song at a time under their own uid, or remove one they added. See [phase-12-collaborative-playlists.md](phase-12-collaborative-playlists.md).

**Rooms.** A room stores its queue and the server time at which the first song started. Every app works out the current song and position from that, so listeners stay together without the owner's app sending anything, and the queue plays on if the owner closes it. Only the owner can change the room; listeners send requests. When the owner stops a room, only the current song is left in the queue; when that ends, the room is closed. Until then the owner can restart it. See [phase-13-rooms.md](phase-13-rooms.md).

**Podcasts.** All episodes of a podcast are in one document, so order, sharing and edits change in one write, together with the public copy. Podcasts aren't songs: they never appear in the library, Trending, Top songs, playlists or rooms, and the duplicate check doesn't apply. Progress is private and saved every 15 s while listening. The playback speed and downloads are kept on the device only. Downloaded copies stay playable after a podcast is deleted or made private, as for songs. See [phase-15-podcasts.md](phase-15-podcasts.md) and [phase-16-podcast-extras.md](phase-16-podcast-extras.md).

**Pinned playlists.** Pinning a friend's public playlist adds its id to `users/{uid}.pinnedPlaylists`. It is a link, not a copy, so it follows the owner's changes and is hidden while the playlist isn't shared.

**Hierarchy:** Folder → Playlists → Songs (Spotify-style). A playlist can sit at the root (`folderId: null`) or inside one folder.

**Public songs (Discover).** Making a song public writes `isPublic: true` on the private song and creates `publicSongs/{songId}` **in one batch**; making it private flips the flag and deletes the copy. The rules only accept a `publicSongs` write when the owner's private song with the same id is public and not deleted after that batch, so the two can't drift apart.

- **Only one public copy per song.** `dupKey` is the normalised title and artist (case, accents, punctuation and "feat." credits ignored; with an unknown artist a 5-second duration bucket is added). Making a song public creates `publicKeys/{dupKey}` in the same batch. Creating a document that already exists is refused by the rules, so a second copy can't go public even if two friends try at the same moment. The rules also require every public song's `dupKey` to have a claim that points back at it. Unsharing, soft delete and a title/artist change release or move the claim in the same batch.
- **Songs shared before this existed** have no `dupKey`. An admin runs **Settings → Duplicate check** once; it claims keys for them and lists copies of each other. Until then, editing or re-sharing such a song also creates its claim.
- **Edit** (title, artist, album, cover): the public copy is updated in the same batch. An **admin** can edit these fields on anyone's public song: the owner's private song, the public copy and the claim change in one batch (rules: an admin may update `title, artist, album, coverPublicId, coverUrl, searchKeywords, dupKey` only, and only while the song is public).
- **Soft delete:** the song is also unshared (`isPublic: false`, copy deleted). Restoring does not re-share it.
- **Hard delete:** the private doc and any leftover copy are deleted together.
- **Others' playlists** keep the song id. A playlist resolves ids against the user's own library *plus* everyone's public songs, so a song that was deleted or made private simply drops out; the playlist page says "N songs are no longer available" with a **Remove them** button. The same applies to a saved queue.
- Removing a friend from `allowedUsers` does **not** remove their public songs. Delete their `publicSongs` docs in the console if needed.
- Cloudinary URLs were already public to anyone who has the link; sharing only makes them findable inside Strum.

---

## Key constraints of going serverless

1. **Unsigned uploads.** The Cloudinary API secret can never be in client code, so uploads use an *unsigned upload preset* restricted by format, size and folder. Anyone who extracts the preset name could upload to the account; acceptable for a friends-only app, and fixable by renaming the preset.
2. **No permanent deletes from the client.** Deleting a Cloudinary asset requires a signed request. We soft-delete in Firestore and clean up in the Cloudinary console occasionally. A single optional Cloud Function can automate this later (needs Firebase Blaze plan).
3. **Free tier budget.** Cloudinary free ≈ 25 credits/month (1 credit ≈ 1 GB storage *or* 1 GB bandwidth *or* 1,000 transformations). Storage and streaming share the budget. We stream a 128 kbps transcode to keep bandwidth down.
4. **iOS background audio** in PWAs is unreliable (may pause on lock/switch). Android and desktop are fine. If needed later, wrap the same code with Capacitor for a native iOS shell.

---

## Folder structure (target)

```
strum/
├─ docs/                       ← these plans
├─ public/                     ← icons, manifest assets
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx                  ← router + layout
│  ├─ config/
│  │  ├─ firebase.ts           ← initializeApp, auth, db
│  │  └─ cloudinary.ts         ← cloud name, preset, URL helpers
│  ├─ features/
│  │  ├─ auth/                 ← AuthProvider, useAuth, LoginPage, RequireAuth
│  │  ├─ library/              ← songs list, song row, song actions
│  │  ├─ upload/               ← upload queue, metadata extraction, UploadPage
│  │  ├─ player/               ← audio engine, store, waveforms, player bar, mini player, Now Playing, queue
│  │  ├─ playlists/            ← playlist list/detail/edit, add-to-playlist dialog
│  │  ├─ folders/              ← folder tree, folder CRUD
│  │  ├─ discover/             ← public songs: Discover page, publicSongs reader, helpers
│  │  ├─ pwa/                  ← install prompt, update toast, offline banner
│  │  ├─ offline/              ← downloads of songs and episodes: audio cache, downloads store, Library's Downloads view, offline prompt
│  │  ├─ podcasts/             ← series and episodes: pages, upload, progress, playing
│  │  ├─ rooms/                ← listening rooms: timeline, session (follows a room), list and room page
│  │  ├─ settings/             ← account and storage, deleted files; admin duplicate check
│  │  ├─ stats/                ← play counting and the Trending page (everyone, my top songs, recently played)
│  │  ├─ theme/                ← palettes, the palette picker, colours from the cover
│  │  └─ search/               ← Search page and quick search (⌘K / Ctrl K)
│  ├─ components/              ← shared UI (Button, Modal, Menu, Toast, Cover, …)
│  ├─ lib/                     ← firestore helpers, formatters, keywords
│  └─ types/                   ← Song, Playlist, Folder, …
├─ firestore.rules
├─ firestore.indexes.json
├─ firebase.json
├─ .env.example
└─ package.json
```

---

## Adding friends

Only emails in `allowedUsers` can use Strum. There are two ways to add someone, and no admin script:

**Invite codes (normal way).** Admins have an **Invites** section in **Settings**:

1. Choose who it's for (optional note), how many people can use it (1, 5 or 10) and how long it lasts (1, 7 or 30 days) → **Create invite**.
2. Send the code to your friend. They sign in with Google, and on the "not on the list" screen they enter the code under "Have an invite code?".
3. They're added to `allowedUsers` straight away, and the invite's `uses` goes up by one.

Revoke an invite from the same section to stop it working. Friends who already joined keep access.

**Manual (console).** Firebase console → **Firestore Database** → **Data** → collection `allowedUsers` → **Add document**. Document ID = the friend's Google email, **all lowercase**. Add `addedAt` (timestamp) and optionally `note`.

**Removing a friend:** Settings → **Friends** → **Remove**. It takes effect straight away. Their `users/{uid}` data and songs stay in the database.

**Becoming an admin (one time).** Add a document to collection `admins`, with ID = your Google email in lowercase and a field `addedAt` (timestamp). Until this exists, the Invites and Friends sections don't appear, but everything else works.

Security rules live in `firestore.rules`; publish them by pasting the file into **Firestore Database → Rules → Publish**. There is no Firebase CLI in this project.

---

## Out of scope (possible later additions)

- Cloud Function for real Cloudinary deletion
- Lyrics
- Podcasts: transcripts, quizzes, outside feeds; downloading new parts of a series by itself
- Native iOS/Android wrapper via Capacitor
- Social features beyond public songs and public playlists (likes, comments, activity)
