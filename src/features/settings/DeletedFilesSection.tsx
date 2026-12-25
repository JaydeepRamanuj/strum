import { Copy, RotateCcw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { toast } from '@/components/toastStore';
import { useAuth } from '@/features/auth/useAuth';
import { hardDeleteSongs, restoreSongs } from '@/features/library/songApi';
import { sortSongs } from '@/features/library/sortSongs';
import { useSongs } from '@/features/library/useSongs';
import {
  deletedItems,
  filesOf,
  restoredEpisode,
  type DeletedItem,
} from '@/features/podcasts/deletedPodcasts';
import { hardDeletePodcast } from '@/features/podcasts/podcastApi';
import { usePodcastStore } from '@/features/podcasts/podcastStore';
import { useUpdatePodcast } from '@/features/podcasts/usePodcastActions';
import type { Song } from '@/types/song';
import { SettingsSection } from './SettingsSection';

/** Lists to-be-removed songs and podcasts, so their Cloudinary files can be deleted by hand, then purged. */
export function DeletedFilesSection() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const { songs, loading, error } = useSongs(true);
  const [busy, setBusy] = useState(false);
  const own = usePodcastStore((s) => s.own);
  const updatePodcast = useUpdatePodcast();
  const sorted = useMemo(() => sortSongs(songs, 'title'), [songs]);
  const podcasts = useMemo(() => deletedItems(own ?? []), [own]);
  const count = sorted.length + podcasts.length;

  /** Audio and cover public IDs, one per line, for pasting into the Cloudinary Media Library. */
  const cloudinaryIds = (list: Song[]) =>
    list.flatMap((s) => [s.cloudinaryPublicId, s.coverPublicId]).filter((id): id is string => !!id);

  const copyIds = async () => {
    try {
      await navigator.clipboard.writeText(
        [...cloudinaryIds(sorted), ...podcasts.flatMap(filesOf)].join('\n'),
      );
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

  const restorePodcast = async (item: DeletedItem) => {
    const { podcast } = item;
    const episode = item.kind === 'episode' ? item.episode : null;
    try {
      await updatePodcast(
        podcast,
        episode ? restoredEpisode(podcast, episode) : { deleted: false },
      );
      toast.success(`Restored "${episode?.title ?? podcast.title}"`);
    } catch {
      toast.error("Couldn't restore that. Check your connection.");
    }
  };

  const purge = async () => {
    if (!uid || count === 0) return;
    const ok = window.confirm(
      `Remove ${count} ${count === 1 ? 'item' : 'items'} from Strum for good?\n\n` +
        'Delete their files in the Cloudinary Media Library first, or they will stay there.',
    );
    if (!ok) return;
    setBusy(true);
    try {
      await hardDeleteSongs(
        uid,
        sorted.map((s) => s.id),
      );
      // Each podcast once, even with several deleted parts.
      for (const podcast of new Set(podcasts.map((item) => item.podcast))) {
        if (podcast.deleted) await hardDeletePodcast(uid, podcast.id);
        else await updatePodcast(podcast, { deletedEpisodes: [] });
      }
      toast.success('Deleted files removed from Strum');
    } catch {
      toast.error("Couldn't remove them. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SettingsSection
      title="Deleted files"
      description="Songs and podcasts you deleted are hidden, not removed. Restore them, or copy their Cloudinary IDs, delete the files in the Cloudinary console, then remove them from Strum."
    >
      {loading && <p className="text-muted">Loading…</p>}
      {error && <p className="text-danger">Couldn't load deleted songs.</p>}

      {!loading && !error && count === 0 && (
        <p className="text-muted">
          Nothing here. Deleted songs and podcasts will show up in this list.
        </p>
      )}

      {count > 0 && (
        <>
          <ul className="border-t border-border">
            {podcasts.map((item) => (
              <DeletedRow
                key={item.kind === 'episode' ? item.episode.id : item.podcast.id}
                title={item.kind === 'episode' ? item.episode.title : item.podcast.title}
                detail={
                  item.kind === 'episode'
                    ? `Part of ${item.podcast.title}`
                    : item.podcast.kind === 'series'
                      ? 'Series'
                      : 'Podcast episode'
                }
                onRestore={() => void restorePodcast(item)}
              />
            ))}
            {sorted.map((song) => (
              <DeletedRow
                key={song.id}
                title={song.title}
                detail={song.artist}
                onRestore={() => void restore(song)}
              />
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

interface DeletedRowProps {
  title: string;
  detail: string;
  onRestore: () => void;
}

function DeletedRow({ title, detail, onRestore }: DeletedRowProps) {
  return (
    <li className="flex min-h-14 items-center gap-3 border-b border-border py-2">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{title}</p>
        <p className="truncate text-xs text-muted">{detail}</p>
      </div>
      <Button variant="ghost" size="sm" aria-label={`Restore ${title}`} onClick={onRestore}>
        <RotateCcw aria-hidden />
        Restore
      </Button>
    </li>
  );
}
