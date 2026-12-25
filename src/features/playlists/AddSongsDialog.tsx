import { useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';
import { SearchField } from '@/components/SearchField';
import { SongPickList } from '@/features/library/SongPickList';
import { useAuth } from '@/features/auth/useAuth';
import { filterSongs } from '@/features/library/sortSongs';
import type { Song } from '@/types/song';
import { useAddToPlaylist, type AddTarget } from './useAddToPlaylist';

interface AddSongsDialogProps {
  playlist: AddTarget;
  /** Songs to pick from: the user's library, plus friends' public songs for a friend's playlist. */
  library: Song[];
  onClose: () => void;
}

/** Pick songs to add to this playlist. Songs already in it are not listed. */
export function AddSongsDialog({ playlist, library, onClose }: AddSongsDialogProps) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const { addTo, dialog: publishDialog } = useAddToPlaylist();

  const inPlaylist = useMemo(() => new Set(playlist.songIds), [playlist.songIds]);
  const candidates = useMemo(
    () =>
      filterSongs(
        library.filter((s) => !inPlaylist.has(s.id)),
        query,
      ),
    [library, inPlaylist, query],
  );

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const add = async () => {
    if (!uid || selected.size === 0) return;
    setBusy(true);
    const ids = [...selected];
    try {
      await addTo(playlist, ids, {
        successMessage: ids.length === 1 ? 'Added 1 song' : `Added ${ids.length} songs`,
        fallbackError: "Couldn't add those songs. Try again.",
        onDone: onClose,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Add songs"
      footer={
        <Button onClick={add} disabled={busy || selected.size === 0}>
          Add {selected.size > 0 ? selected.size : ''} {selected.size === 1 ? 'song' : 'songs'}
        </Button>
      }
    >
      <SearchField
        label="Find songs"
        value={query}
        onChange={setQuery}
        placeholder="Find songs"
        className="mb-2.5 bg-bg!"
      />
      {candidates.length === 0 ? (
        <p className="py-7 text-center text-muted">
          {library.every((s) => inPlaylist.has(s.id))
            ? 'All your songs are already here.'
            : 'No songs match.'}
        </p>
      ) : (
        <SongPickList
          songs={candidates}
          picked={selected}
          onToggle={toggle}
          markPrivate={'ownerUid' in playlist || playlist.isPublic}
        />
      )}
      {publishDialog}
    </Modal>
  );
}
