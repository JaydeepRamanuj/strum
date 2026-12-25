import { useState, type ReactNode } from 'react';
import { toast } from '@/components/toastStore';
import { useAuth } from '@/features/auth/useAuth';
import { friendlyError } from '@/lib/errors';
import type { PublicPlaylist } from '@/features/discover/publicPlaylists';
import type { Playlist } from '@/types/playlist';
import { planIsClean, type PublishPlan } from './publicPlaylistPlan';
import { addSongs, applyPublishPlan, contributeSongs } from './playlistApi';
import { PublishSongsDialog } from './PublishSongsDialog';
import { usePublishContext } from './usePublishContext';

interface Options {
  successMessage: string;
  fallbackError: string;
  /** Called after the songs were added (close the dialog that started this). */
  onDone: () => void;
}

/** One of the user's own playlists, or a friend's collaborative one. */
export type AddTarget = Playlist | PublicPlaylist;

interface Pending {
  playlist: AddTarget;
  songIds: string[];
  plan: PublishPlan;
  options: Options;
}

/**
 * Adds songs to a playlist. A public playlist can only hold public songs, so for one the songs
 * are checked first: private songs are made public (after the user confirms) and songs that
 * already have a public copy use that copy. A friend's collaborative playlist is always
 * public. Render `dialog` next to the caller.
 */
export function useAddToPlaylist(): {
  addTo: (playlist: AddTarget, songIds: string[], options: Options) => Promise<void>;
  dialog: ReactNode;
} {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const { owner, planFor } = usePublishContext();
  const [pending, setPending] = useState<Pending | null>(null);

  const run = async (playlist: AddTarget, songIds: string[], plan: PublishPlan | null) => {
    if (!uid || !owner) return;
    if (plan) await applyPublishPlan(owner, plan);
    const ids = plan ? plan.songIds : songIds;
    if ('ownerUid' in playlist && playlist.ownerUid !== uid) {
      // A public copy used instead of a private song may already be in the playlist.
      const added = ids.filter((id) => !playlist.songIds.includes(id));
      await contributeSongs(owner, playlist.ownerUid, playlist.id, added);
      return;
    }
    await addSongs(uid, playlist.id, ids);
  };

  const addTo = async (playlist: AddTarget, songIds: string[], options: Options) => {
    if (!uid || !owner) return;
    const plan = 'ownerUid' in playlist || playlist.isPublic ? planFor(songIds) : null;
    if (plan && plan.songIds.length === 0) {
      toast.error("Those songs can't go into a public playlist.");
      return;
    }
    if (plan && !planIsClean(plan)) {
      setPending({ playlist, songIds, plan, options });
      return;
    }
    try {
      await run(playlist, songIds, plan);
      toast.success(options.successMessage);
      options.onDone();
    } catch (err) {
      toast.error(friendlyError(err, options.fallbackError));
    }
  };

  const dialog = pending ? (
    <PublishSongsDialog
      title={`Add to “${pending.playlist.name}”`}
      confirmLabel="Make public and add"
      plan={pending.plan}
      onClose={() => setPending(null)}
      onConfirm={async () => {
        await run(pending.playlist, pending.songIds, pending.plan);
        toast.success(pending.options.successMessage);
        pending.options.onDone();
      }}
    />
  ) : null;

  return { addTo, dialog };
}
