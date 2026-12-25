import { Check } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';
import { Select } from '@/components/Select';
import { toast } from '@/components/toastStore';
import { usePublicPlaylists } from '@/features/discover/usePublicPlaylists';
import { usePlayableSongs, usePublicSongs } from '@/features/discover/usePublicSongs';
import { filterSongs } from '@/features/library/sortSongs';
import { applyPublishPlan } from '@/features/playlists/playlistApi';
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
  /** Gets public songs only, in the order they were picked. Throwing keeps the dialog open. */
  onPick: (songs: Song[]) => Promise<void>;
  onClose: () => void;
}

const ALL = 'all';
const count = (n: number) => `${n} ${n === 1 ? 'song' : 'songs'}`;

/**
 * Picks songs for a room, from everything the user can play or from one playlist. Friends can only
 * hear public songs, so the user's private ones are made public first, after they confirm.
 */
export function SongPickerDialog({
  title,
  verb,
  excludeIds,
  max,
  onPick,
  onClose,
}: SongPickerDialogProps) {
  const { songs: playable } = usePlayableSongs();
  const { songs: publicSongs } = usePublicSongs();
  const { playlists: own } = usePlaylists();
  const { playlists: shared } = usePublicPlaylists();
  const { owner, planFor } = usePublishContext();
  const [from, setFrom] = useState(ALL);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const [plan, setPlan] = useState<PublishPlan | null>(null);
  const [busy, setBusy] = useState(false);

  const lists = useMemo(() => {
    const ownIds = new Set(own.map((p) => p.id));
    return [...own, ...shared.filter((p) => !ownIds.has(p.id))];
  }, [own, shared]);

  const candidates = useMemo(() => {
    const list = lists.find((p) => p.id === from);
    const songs = list ? resolvePlaylistSongs(list.songIds, playable) : playable;
    const excluded = new Set(excludeIds);
    return filterSongs(
      songs.filter((s) => !excluded.has(s.id)),
      query,
    );
  }, [lists, from, playable, excludeIds, query]);

  const full = picked.size >= max;
  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(id) && next.size < max) next.add(id);
      return next;
    });
  const pickAll = () =>
    setPicked((prev) => new Set([...prev, ...candidates.map((s) => s.id)].slice(0, max)));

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
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input
          type="search"
          aria-label="Find songs"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find songs"
          className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-surface-2 px-3 text-sm outline-none focus:border-accent"
        />
        {lists.length > 0 && (
          <Select
            label="Pick from"
            value={from}
            onChange={setFrom}
            options={[
              { value: ALL, label: 'All songs' },
              ...lists.map((p) => ({ value: p.id, label: p.name })),
            ]}
          />
        )}
      </div>

      {candidates.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">No songs to pick here.</p>
      ) : (
        <>
          <div className="mb-1 flex items-center justify-between gap-2 text-xs text-muted">
            <span>
              {full ? `That's the most you can pick (${max}).` : count(candidates.length)}
            </span>
            {from !== ALL && !full && (
              <button
                type="button"
                onClick={pickAll}
                className="font-medium text-fg underline-offset-4 hover:underline"
              >
                Select all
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
