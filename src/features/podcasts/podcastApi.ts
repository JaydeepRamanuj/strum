import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import type { EpisodeProgress, Podcast, PodcastProgress } from '@/types/podcast';
import type { SongOwner } from '@/types/song';
import {
  contentFields,
  publicFields,
  toPodcast,
  toProgress,
  toPublicPodcast,
  type PodcastContent,
} from './podcastData';

/** Discover loads at most this many shared podcasts (newest shared first). */
const MAX_PUBLIC_PODCASTS = 200;

const podcastsRef = (uid: string) => collection(db, 'users', uid, 'podcasts');
const podcastRef = (uid: string, id: string) => doc(db, 'users', uid, 'podcasts', id);
/** The copy friends see (docs/README.md, Data model). */
const publicPodcastRef = (id: string) => doc(db, 'publicPodcasts', id);
const progressRef = (uid: string, podcastId: string) =>
  doc(db, 'users', uid, 'podcastProgress', podcastId);

/** Live list of the user's podcasts, deleted ones included. Returns the unsubscribe function. */
export function subscribePodcasts(
  uid: string,
  onNext: (podcasts: Podcast[]) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    podcastsRef(uid),
    (snap) =>
      onNext(snap.docs.map((d) => toPodcast(d.id, d.data({ serverTimestamps: 'estimate' })))),
    onError,
  );
}

/** Live list of every shared podcast, the user's own included. */
export function subscribePublicPodcasts(
  onNext: (podcasts: Podcast[]) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    query(
      collection(db, 'publicPodcasts'),
      orderBy('sharedAt', 'desc'),
      limit(MAX_PUBLIC_PODCASTS),
    ),
    (snap) =>
      onNext(snap.docs.map((d) => toPublicPodcast(d.id, d.data({ serverTimestamps: 'estimate' })))),
    onError,
  );
}

/** Creates a podcast, and its public copy if it is shared straight away. Returns the new id. */
export async function createPodcast(
  owner: SongOwner,
  content: PodcastContent,
  isPublic: boolean,
): Promise<string> {
  const ref = doc(podcastsRef(owner.uid));
  const batch = writeBatch(db);
  batch.set(ref, {
    ...contentFields(content),
    deletedEpisodes: [],
    isPublic,
    deleted: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  if (isPublic) {
    batch.set(publicPodcastRef(ref.id), {
      ...publicFields(content, owner),
      sharedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  return ref.id;
}

export type PodcastPatch = Partial<
  Omit<PodcastContent, 'kind'> & Pick<Podcast, 'deletedEpisodes' | 'isPublic' | 'deleted'>
>;

/**
 * Changes one of the user's podcasts. Its public copy is written, created or removed in the same batch,
 * so friends never see something else than the owner. A deleted podcast isn't shared any more.
 */
export async function updatePodcast(
  owner: SongOwner,
  podcast: Podcast,
  patch: PodcastPatch,
): Promise<void> {
  const next = { ...podcast, ...patch };
  if (next.deleted) next.isPublic = false;

  const batch = writeBatch(db);
  batch.update(podcastRef(owner.uid, podcast.id), {
    ...patch,
    isPublic: next.isPublic,
    updatedAt: serverTimestamp(),
  });
  const copy = publicPodcastRef(podcast.id);
  if (next.isPublic) {
    const fields = { ...publicFields(next, owner), updatedAt: serverTimestamp() };
    if (podcast.isPublic) batch.update(copy, fields);
    else batch.set(copy, { ...fields, sharedAt: serverTimestamp() });
  } else if (podcast.isPublic) {
    batch.delete(copy);
  }
  await batch.commit();
}

/** Removes the podcast's documents for good. Its Cloudinary files must be removed separately. */
export async function hardDeletePodcast(uid: string, podcastId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(podcastRef(uid, podcastId));
  batch.delete(publicPodcastRef(podcastId));
  batch.delete(progressRef(uid, podcastId));
  await batch.commit();
}

/** Live progress of the signed-in user, by podcast id. */
export function subscribeProgress(
  uid: string,
  onNext: (progress: Record<string, PodcastProgress>) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    collection(db, 'users', uid, 'podcastProgress'),
    (snap) =>
      onNext(
        Object.fromEntries(
          snap.docs.map((d) => [d.id, toProgress(d.data({ serverTimestamps: 'estimate' }))]),
        ),
      ),
    onError,
  );
}

/** Saves how far one episode is. The other episodes keep theirs. */
export async function saveEpisodeProgress(
  uid: string,
  podcastId: string,
  episodeId: string,
  entry: EpisodeProgress,
): Promise<void> {
  await setDoc(
    progressRef(uid, podcastId),
    { lastEpisodeId: episodeId, episodes: { [episodeId]: entry }, updatedAt: serverTimestamp() },
    { merge: true },
  );
}

/** Replaces the progress of a whole podcast; null forgets it. */
export async function replaceProgress(
  uid: string,
  podcastId: string,
  progress: Pick<PodcastProgress, 'lastEpisodeId' | 'episodes'> | null,
): Promise<void> {
  if (!progress) {
    await deleteDoc(progressRef(uid, podcastId));
    return;
  }
  await setDoc(progressRef(uid, podcastId), {
    lastEpisodeId: progress.lastEpisodeId,
    episodes: progress.episodes,
    updatedAt: serverTimestamp(),
  });
}
