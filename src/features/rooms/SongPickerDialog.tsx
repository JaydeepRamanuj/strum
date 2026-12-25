import { useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { textLinkClass } from '@/components/fieldStyles';
import { Modal } from '@/components/Modal';
import { SearchField } from '@/components/SearchField';
import { SongPickList } from '@/features/library/SongPickList';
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
      <div className="mb-3 flex items-center gap-2">
        <SearchField
          label="Find songs"
          value={query}
          onChange={setQuery}
          placeholder="Find songs"
          className="flex-1 bg-bg!"
        />
        {lists.length > 0 && (
          <Select
            label="Pick from"
            className="w-2/5"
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
        <p className="py-7 text-center text-muted">No songs to pick here.</p>
      ) : (
        <>
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs text-muted">
            <span>
              {full ? `That's the most you can pick (${max}).` : count(candidates.length)}
            </span>
            {from !== ALL && !full && (
              <button type="button" onClick={pickAll} className={textLinkClass}>
                Select all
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
