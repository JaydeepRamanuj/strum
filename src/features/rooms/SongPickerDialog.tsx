import { ArrowLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { textLinkClass } from '@/components/fieldStyles';
import { Modal } from '@/components/Modal';
import { SearchField } from '@/components/SearchField';
import { Segmented } from '@/components/Segmented';
import { SongPickList } from '@/features/library/SongPickList';
import { toast } from '@/components/toastStore';
import { usePublicPlaylists } from '@/features/discover/usePublicPlaylists';
import { usePlayableSongs, usePublicSongs } from '@/features/discover/usePublicSongs';
import { filterSongs } from '@/features/library/sortSongs';
import { applyPublishPlan } from '@/features/playlists/playlistApi';
import { PlaylistCover } from '@/features/playlists/PlaylistCover';
import { planIsClean, type PublishPlan } from '@/features/playlists/publicPlaylistPlan';
import { PublishSongsDialog } from '@/features/playlists/PublishSongsDialog';
import { resolvePlaylistSongs } from '@/features/playlists/resolvePlaylistSongs';
import { usePlaylists } from '@/features/playlists/usePlaylists';
import { usePublishContext } from '@/features/playlists/usePublishContext';
import { friendlyError } from '@/lib/errors';
import type { Song } from '@/types/song';

interface SongPickerDialogProps {
  title: string;
  /** "Add" or "Request". */
  verb: string;
  /** Songs already in the room or requested aren't listed. */
  excludeIds: string[];
  /** The most songs that can be picked. */
  max: number;
  /** Opening a playlist ticks all its songs. */
  pickWholePlaylists?: boolean;
  /** Gets public songs only, in the order they were picked. Throwing keeps the dialog open. */
  onPick: (songs: Song[]) => Promise<void>;
  onClose: () => void;
}

type Tab = 'songs' | 'playlists';
const TABS: { id: Tab; label: string }[] = [
  { id: 'songs', label: 'Songs' },
  { id: 'playlists', label: 'Playlists' },
];
const count = (n: number) => `${n} ${n === 1 ? 'song' : 'songs'}`;

/**
 * Picks songs for a room, one by one or a whole playlist at a time: opening a playlist ticks all its
 * songs, and any can be unticked. Friends can only hear public songs, so the user's private ones are
 * made public first, after they confirm.
 */
export function SongPickerDialog({
  title,
  verb,
  excludeIds,
  max,
  pickWholePlaylists = false,
  onPick,
  onClose,
}: SongPickerDialogProps) {
  const { songs: playable } = usePlayableSongs();
  const { songs: publicSongs } = usePublicSongs();
  const { playlists: own } = usePlaylists();
  const { playlists: shared } = usePublicPlaylists();
  const { owner, planFor } = usePublishContext();
  const [tab, setTab] = useState<Tab>('songs');
  const [listId, setListId] = useState<string | null>(null);
  /** Playlists that were ticked on opening. Coming back to one keeps the user's own choice. */
  const [opened, setOpened] = useState<Set<string>>(() => new Set());
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [plan, setPlan] = useState<PublishPlan | null>(null);
  const [busy, setBusy] = useState(false);

  const lists = useMemo(() => {
    const ownIds = new Set(own.map((p) => p.id));
    return [
      ...own.map((p) => ({ ...p, by: null })),
      ...shared.filter((p) => !ownIds.has(p.id)).map((p) => ({ ...p, by: p.ownerName })),
    ];
  }, [own, shared]);
  const list = tab === 'playlists' ? lists.find((p) => p.id === listId) : undefined;

  const candidates = useMemo(() => {
    const songs = list ? resolvePlaylistSongs(list.songIds, playable) : playable;
    const excluded = new Set(excludeIds);
    return filterSongs(
      songs.filter((s) => !excluded.has(s.id)),
      query,
    );
  }, [list, playable, excludeIds, query]);

  const showSongs = tab === 'songs' || list !== undefined;
  const full = picked.size >= max;
  const allPicked = candidates.every((s) => picked.has(s.id));
  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(id) && next.size < max) next.add(id);
      return next;
    });
  const pickAll = (songs: Song[]) =>
    setPicked((prev) => new Set([...prev, ...songs.map((s) => s.id)].slice(0, max)));
  const pickNone = () =>
    setPicked((prev) => {
      const next = new Set(prev);
      for (const song of candidates) next.delete(song.id);
      return next;
    });

  const songsLeftIn = (songIds: string[]) => {
    const excluded = new Set(excludeIds);
    return resolvePlaylistSongs(songIds, playable).filter((s) => !excluded.has(s.id));
  };
  const openList = (id: string, songs: Song[]) => {
    setListId(id);
    setQuery('');
    if (!pickWholePlaylists || opened.has(id)) return;
    setOpened((prev) => new Set(prev).add(id));
    pickAll(songs);
  };

  const finish = async (final: PublishPlan) => {
    if (!owner) return;
    await applyPublishPlan(owner, final);
    const byId = new Map([...publicSongs, ...playable].map((s) => [s.id, s]));
    await onPick(final.songIds.flatMap((id) => byId.get(id) ?? []));
    onClose();
  };

  const submit = async () => {
    const next = planFor([...picked]);
    if (!planIsClean(next)) {
      setPlan(next);
      return;
    }
    setBusy(true);
    try {
      await finish(next);
    } catch (err) {
      toast.error(friendlyError(err, "Couldn't do that. Check your connection and try again."));
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={title}
      footer={
        <Button onClick={() => void submit()} disabled={busy || picked.size === 0}>
          {picked.size === 0 ? verb : `${verb} ${count(picked.size)}`}
        </Button>
      }
    >
      {lists.length > 0 && (
        <div className="mb-3">
          <Segmented
            tabs
            label="Pick from"
            value={tab}
            options={TABS}
            onChange={(id) => {
              setTab(id);
              setListId(null);
              setQuery('');
            }}
          />
        </div>
      )}

      {list && (
        <button
          type="button"
          onClick={() => {
            setListId(null);
            setQuery('');
          }}
          className="mb-2 -ml-1 flex max-w-full items-center gap-1.5 rounded-[7px] py-1.5 pr-2 pl-1 font-medium"
        >
          <ArrowLeft className="size-4.5 shrink-0 text-muted" aria-hidden />
          <span className="sr-only">Back to playlists from</span>
          <span className="truncate">{list.name}</span>
        </button>
      )}

      {showSongs && (
        <SearchField
          label="Find songs"
          value={query}
          onChange={setQuery}
          placeholder="Find songs"
          className="mb-3 bg-bg!"
        />
      )}

      {!showSongs && (
        <ul className="-mx-2.5 max-h-[48dvh] overflow-y-auto">
          {lists.map((p) => {
            const songs = songsLeftIn(p.songIds);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  disabled={songs.length === 0}
                  onClick={() => openList(p.id, songs)}
                  className="flex min-h-12.5 w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left -outline-offset-2 hover:bg-hover disabled:pointer-events-none disabled:opacity-60"
                >
                  <PlaylistCover
                    coverUrl={p.coverUrl}
                    songs={resolvePlaylistSongs(p.songIds, playable)}
                    seed={p.id}
                    className="size-9.5"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.name}</span>
                    <span className="block truncate text-xs text-muted">
                      {[p.by, songs.length === 0 ? 'No songs to pick' : count(songs.length)]
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {showSongs && candidates.length === 0 && (
        <p className="py-7 text-center text-muted">No songs to pick here.</p>
      )}
      {showSongs && candidates.length > 0 && (
        <>
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-muted">
            <span>
              {full ? `That's the most you can pick (${max}).` : count(candidates.length)}
            </span>
            {list && (allPicked || !full) && (
              <button
                type="button"
                onClick={() => (allPicked ? pickNone() : pickAll(candidates))}
                className={textLinkClass}
              >
                {allPicked ? 'Clear all' : 'Select all'}
              </button>
            )}
          </div>
          <SongPickList
            songs={candidates}
            picked={picked}
            onToggle={toggle}
            full={full}
            markPrivate
          />
        </>
      )}

      {plan && (
        <PublishSongsDialog
          title={title}
          confirmLabel={plan.toShare.length > 0 ? `Make public and ${verb.toLowerCase()}` : verb}
          reason="Everyone in a room has to be able to play its songs, so they have to be public."
          plan={plan}
          onClose={() => setPlan(null)}
          onConfirm={() => finish(plan)}
        />
      )}
    </Modal>
  );
}
