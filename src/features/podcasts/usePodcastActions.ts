import { toast } from '@/components/toastStore';
import { useAuth } from '@/features/auth/useAuth';
import { ownerNameFor } from '@/features/discover/publicSongs';
import type { Podcast } from '@/types/podcast';
import { updatePodcast, type PodcastPatch } from './podcastApi';

/** Saves changes to one of the user's own podcasts. */
export function useUpdatePodcast(): (podcast: Podcast, patch: PodcastPatch) => Promise<void> {
  const { user } = useAuth();
  return async (podcast, patch) => {
    if (!user) throw new Error('Not signed in');
    await updatePodcast({ uid: user.uid, name: ownerNameFor(user) }, podcast, patch);
  };
}

/** Runs a change and says how it went. */
export async function report(change: Promise<void>, done: string, failed: string): Promise<void> {
  try {
    await change;
    toast.success(done);
  } catch {
    toast.error(failed);
  }
}
