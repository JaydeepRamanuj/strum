import { Check, Plus } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { inputClass } from '@/components/fieldStyles';
import { Modal } from '@/components/Modal';
import { SearchField } from '@/components/SearchField';
import { toast } from '@/components/toastStore';
import { useAuth } from '@/features/auth/useAuth';
import { usePublicPlaylists } from '@/features/discover/usePublicPlaylists';
import { usePlayableSongs } from '@/features/discover/usePublicSongs';
import { flattenFolders } from '@/features/folders/folderTree';
import { useFolders } from '@/features/folders/useFolders';
import { friendlyError } from '@/lib/errors';
import { normalizeText } from '@/lib/keywords';
import { addSongs, createPlaylist } from './playlistApi';
import { PlaylistCover } from './PlaylistCover';
import { resolvePlaylistSongs } from './resolvePlaylistSongs';
import { useAddToPlaylist, type AddTarget } from './useAddToPlaylist';
import { usePlaylists } from './usePlaylists';

interface AddToPlaylistDialogProps {
  songIds: string[];
  onClose: () => void;
}

/**
 * Adds one or more songs to a playlist. Playlists that already hold every song show a check.
 * Adding never creates duplicates (arrayUnion). Friends' playlists that let friends add songs are
 * listed after the user's own.
 */
export function AddToPlaylistDialog({ songIds, onClose }: AddToPlaylistDialogProps) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const { playlists, loading } = usePlaylists();
  const { playlists: publicPlaylists } = usePublicPlaylists();
  const { songs: playable } = usePlayableSongs();
  const { folders } = useFolders();
  const [filter, setFilter] = useState('');
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const { addTo: addToPlaylist, dialog: publishDialog } = useAddToPlaylist();

  const labels = useMemo(
    () => new Map(flattenFolders(folders).map((r) => [r.folder.id, r.label])),
    [folders],
  );

  const visible = useMemo(() => {
    const words = normalizeText(filter).split(' ').filter(Boolean);
    const pick = (list: AddTarget[]) =>
      [...list]
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
        .filter((p) => {
          const text = normalizeText(p.name);
          return words.every((w) => text.includes(w));
        });
    return [
      ...pick(playlists),
      ...pick(publicPlaylists.filter((p) => p.collaborative && p.ownerUid !== uid)),
    ];
  }, [playlists, publicPlaylists, filter, uid]);

  const placeLabel = (p: AddTarget) => {
    if ('ownerUid' in p) return `By ${p.ownerName}`;
    return (p.folderId ? labels.get(p.folderId) : undefined) ?? 'Library';
  };
  const hasAll = (p: AddTarget) => songIds.every((id) => p.songIds.includes(id));

  const addTo = async (playlist: AddTarget) => {
    const missing = songIds.filter((id) => !playlist.songIds.includes(id));
    if (missing.length === 0) return;
    setBusy(true);
    try {
      await addToPlaylist(playlist, missing, {
        successMessage:
          missing.length === 1 ? `Added to “${playlist.name}”` : `Added ${missing.length} songs`,
        fallbackError: "Couldn't add to that playlist. Try again.",
        onDone: onClose,
      });
    } finally {
      setBusy(false);
    }
  };

  const createAndAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!uid) return;
    setBusy(true);
    try {
      const id = await createPlaylist(uid, newName);
      await addSongs(uid, id, songIds);
      toast.success(`Created “${newName.trim()}” and added the songs`);
      onClose();
    } catch (err) {
      toast.error(friendlyError(err, "Couldn't create that playlist. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Add to playlist">
      <form onSubmit={createAndAdd} className="mb-3 flex gap-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">New playlist name</span>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New playlist"
            maxLength={150}
            className={inputClass}
          />
        </label>
        <Button type="submit" variant="secondary" disabled={busy || !newName.trim()}>
          <Plus aria-hidden />
          Create
        </Button>
      </form>

      <SearchField
        label="Find a playlist"
        value={filter}
        onChange={setFilter}
        placeholder="Find a playlist"
        className="mb-2 bg-bg!"
      />

      <ul className="-mx-2.5 max-h-[48dvh] overflow-y-auto">
        {loading && <li className="py-6 text-center text-muted">Loading playlists…</li>}
        {!loading && visible.length === 0 && (
          <li className="py-6 text-center text-muted">
            {playlists.length === 0 ? 'No playlists yet. Create one above.' : 'No matches.'}
          </li>
        )}
        {visible.map((p) => {
          const added = hasAll(p);
          return (
            <li key={p.id}>
              <button
                type="button"
                disabled={busy || added}
                onClick={() => addTo(p)}
                className="flex min-h-12.5 w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left -outline-offset-2 hover:bg-hover disabled:pointer-events-none disabled:opacity-60"
              >
                <PlaylistCover
                  coverUrl={null}
                  songs={resolvePlaylistSongs(p.songIds.slice(0, 4), playable)}
                  seed={p.id}
                  className="size-9.5"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{p.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {placeLabel(p)}, {p.songIds.length} {p.songIds.length === 1 ? 'song' : 'songs'}
                  </span>
                </span>
                {added && (
                  <span className="flex items-center gap-1 text-xs text-accent">
                    <Check className="size-4" aria-hidden />
                    Added
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {publishDialog}
    </Modal>
  );
}
