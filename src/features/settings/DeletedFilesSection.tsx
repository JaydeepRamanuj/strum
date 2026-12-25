import { Copy, RotateCcw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { toast } from '@/components/toastStore';
import { useAuth } from '@/features/auth/useAuth';
import { hardDeleteSongs, restoreSongs } from '@/features/library/songApi';
import { sortSongs } from '@/features/library/sortSongs';
import { useSongs } from '@/features/library/useSongs';
import type { Song } from '@/types/song';
import { SettingsSection } from './SettingsSection';

/** Lists to-be-removed songs, so their Cloudinary files can be deleted by hand, then purged. */
export function DeletedFilesSection() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const { songs, loading, error } = useSongs(true);
  const [busy, setBusy] = useState(false);
  const sorted = useMemo(() => sortSongs(songs, 'title'), [songs]);

  /** Audio and cover public IDs, one per line, for pasting into the Cloudinary Media Library. */
  const cloudinaryIds = (list: Song[]) =>
    list.flatMap((s) => [s.cloudinaryPublicId, s.coverPublicId]).filter((id): id is string => !!id);

  const copyIds = async () => {
    try {
      await navigator.clipboard.writeText(cloudinaryIds(sorted).join('\n'));
      toast.success('Cloudinary IDs copied');
    } catch {
      toast.error("Couldn't copy. Your browser blocked clipboard access.");
    }
  };

  const restore = async (song: Song) => {
    if (!uid) return;
    try {
      await restoreSongs(uid, [song.id]);
      toast.success(`Restored "${song.title}"`);
    } catch {
      toast.error("Couldn't restore that song. Check your connection.");
    }
  };

  const purge = async () => {
    if (!uid || sorted.length === 0) return;
    const ok = window.confirm(
      `Remove ${sorted.length} ${sorted.length === 1 ? 'song' : 'songs'} from Strum for good?\n\n` +
        'Delete their files in the Cloudinary Media Library first, or they will stay there.',
    );
    if (!ok) return;
    setBusy(true);
    try {
      await hardDeleteSongs(
        uid,
        sorted.map((s) => s.id),
      );
      toast.success('Deleted songs removed from Strum');
    } catch {
      toast.error("Couldn't remove them. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsSection
      title="Deleted files"
      description="Songs you deleted are hidden, not removed. Restore them, or copy their Cloudinary IDs, delete the files in the Cloudinary console, then remove them from Strum."
    >
      {loading && <p className="text-muted">Loading…</p>}
      {error && <p className="text-danger">Couldn't load deleted songs.</p>}

      {!loading && !error && sorted.length === 0 && (
        <p className="text-muted">Nothing here. Deleted songs will show up in this list.</p>
      )}

      {sorted.length > 0 && (
        <>
          <ul className="border-t border-border">
            {sorted.map((song) => (
              <li
                key={song.id}
                className="flex min-h-14 items-center gap-3 border-b border-border py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{song.title}</p>
                  <p className="truncate text-xs text-muted">{song.artist}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Restore ${song.title}`}
                  onClick={() => restore(song)}
                >
                  <RotateCcw aria-hidden />
                  Restore
                </Button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={copyIds}>
              <Copy aria-hidden />
              Copy Cloudinary IDs
            </Button>
            <Button variant="danger" size="sm" onClick={purge} disabled={busy}>
              <Trash2 aria-hidden />
              I've removed them from Cloudinary
            </Button>
          </div>
        </>
      )}
    </SettingsSection>
  );
}
