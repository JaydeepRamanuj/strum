# Phase 12 — Collaborative playlists

**Goal:** friends can build a playlist together.

## Owner decisions
- The owner of a **public** playlist turns on "Let friends add songs". Any friend can then add songs;
  there is no list of chosen people.
- A friend can remove only the songs they added. Only the owner can rename, describe, reorder, remove
  any song, or turn it off.
- Each song a friend added shows who added it.
- Every song must be public, as in any public playlist.

## Approaches considered
| How a friend's change is saved | Trade-off |
|---|---|
| **The friend writes the owner's playlist and its public copy in one batch (chosen)** | One list, one order, and every screen keeps working. The rules must allow a very narrow write on someone else's playlist. |
| Friends' songs kept in a separate list, merged on screen | Simpler rules, but two lists to merge on every screen and no single order for the owner to rearrange. |
| Friends send suggestions the owner accepts | No shared write, but needs the owner for every song. That is how rooms work, not playlists. |

## Data
On both `users/{uid}/playlists/{id}` and `publicPlaylists/{id}`:
- `collaborative?: boolean` (missing = false). Turned off when the playlist is made private.
- `addedBy?: { [songId]: { uid, name } }`, only for songs friends added.
- `lastSongId?: string`, the song a friend's last write added or removed, so the rules can check it.

A friend's write changes one song. Adding several songs is several writes, one after another.

## Rules
A friend may update the two documents only while the playlist is public and collaborative, only the
fields `songIds`, `addedBy`, `lastSongId` and `updatedAt`, and only to
- **add** one public song at the end of the list, marked with their own uid, or
- **remove** one song that is marked with their own uid.

Both documents must be equal after the batch, whoever writes.

## Tasks
1. Types, `playlistApi` (`setCollaborative`, `contributeSongs`, `removeContribution`), rules, data model.
2. Owner: menu item, badge and "Added by" on the playlist page.
3. Friends: **Add songs** and **Remove from playlist** on the shared playlist's page (`/discover/playlist/:id`);
   friends' collaborative playlists listed in the "Add to playlist" dialog.
4. Tests, browser check, docs, handoff.

## Known limits
- A public playlist can't be empty when it is shared, and one with no playable songs is hidden, so
  friends can't start from an empty list.
- If two friends add the same song at the same moment, the second one gets an error.
- A song someone made private or deleted drops out for everyone, as in any public playlist.

## Acceptance criteria
- The owner can turn it on and off; only then do friends see **Add songs**.
- A friend's private song is made public, after they confirm, before it is added.
- A friend sees "Remove from playlist" only on songs they added.
- Rules refuse: adding when it is off, adding a private song, adding under someone else's name, removing
  someone else's song, reordering or renaming as a friend, changing only one of the two documents.
