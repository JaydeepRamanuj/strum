import { ArrowLeft, Check, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';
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
      <div
        role="tablist"
        aria-label="Pick from"
        className="mb-3 inline-flex rounded-full bg-surface-2 p-1"
      >
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => {
              setTab(id);
              setListId(null);
              setQuery('');
            }}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              tab === id ? 'bg-surface text-fg shadow' : 'text-muted hover:text-fg'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {list && (
        <button
          type="button"
          onClick={() => {
            setListId(null);
            setQuery('');
          }}
          className="mb-2 flex max-w-full items-center gap-2 text-sm font-medium"
        >
          <ArrowLeft className="size-4 shrink-0 text-muted" aria-hidden />
          <span className="sr-only">Back to playlists from</span>
          <span className="truncate">{list.name}</span>
        </button>
      )}

      {showSongs && (
        <input
          type="search"
          aria-label="Find songs"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find songs"
          className="mb-3 h-10 w-full rounded-lg border border-border bg-surface-2 px-3 text-sm outline-none focus:border-accent"
        />
      )}

      {!showSongs &&
        (lists.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">No playlists yet.</p>
        ) : (
          <ul className="max-h-[45dvh] space-y-0.5 overflow-y-auto">
            {lists.map((p) => {
              const songs = songsLeftIn(p.songIds);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    disabled={songs.length === 0}
                    onClick={() => openList(p.id, songs)}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-surface-2 disabled:opacity-50"
                  >
                    <PlaylistCover
                      coverUrl={p.coverUrl}
                      songs={resolvePlaylistSongs(p.songIds, playable)}
                      seed={p.id}
                      className="size-10"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{p.name}</span>
                      <span className="block truncate text-xs text-muted">
                        {[p.by, songs.length === 0 ? 'No songs to pick' : count(songs.length)]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        ))}

      {showSongs && candidates.length === 0 && (
        <p className="py-8 text-center text-sm text-muted">No songs to pick here.</p>
      )}
      {showSongs && candidates.length > 0 && (
        <>
          <div className="mb-1 flex items-center justify-between gap-2 text-xs text-muted">
            <span>
              {full ? `That's the most you can pick (${max}).` : count(candidates.length)}
            </span>
            {list && (allPicked || !full) && (
              <button
                type="button"
                onClick={() => (allPicked ? pickNone() : pickAll(candidates))}
                className="font-medium text-fg underline-offset-4 hover:underline"
              >
                {allPicked ? 'Clear all' : 'Select all'}
              </button>
            )}
          </div>
          <ul className="max-h-[45dvh] space-y-0.5 overflow-y-auto">
            {candidates.map((song) => {
              const checked = picked.has(song.id);
              return (
                <li key={song.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    disabled={full && !checked}
                    onClick={() => toggle(song.id)}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-surface-2 disabled:opacity-50"
                  >
                    <span
                      className={`flex size-5 shrink-0 items-center justify-center rounded border ${checked ? 'border-accent bg-accent text-accent-fg' : 'border-muted'}`}
                      aria-hidden
                    >
                      {checked && <Check className="size-3.5" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{song.title}</span>
                      <span className="block truncate text-xs text-muted">{song.artist}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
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
