import { create } from 'zustand';
import { toast } from '@/components/toastStore';
import { readWave } from '@/features/player/waveformStore';
import {
  deleteByToken,
  uploadToCloudinary,
  type CloudinaryResult,
} from '@/features/upload/cloudinaryUpload';
import { extractMetadata, titleFromFileName } from '@/features/upload/extractMetadata';
import { AUDIO_EXTENSIONS, isAudioFile } from '@/features/upload/validateFile';
import type { Episode, PodcastKind } from '@/types/podcast';
import type { SongOwner } from '@/types/song';
import { episodeTitle, inListeningOrder, moveIndex } from './episodeFiles';
import { createPodcast, updatePodcast } from './podcastApi';
import { MAX_EPISODES } from './podcastData';
import { findPodcast } from './podcastStore';

export interface PartFile {
  key: string;
  file: File;
  title: string;
  description: string;
  durationSec: number;
  /** Tags are still being read. */
  reading: boolean;
  tooBig: boolean;
  status: 'waiting' | 'uploading' | 'uploaded' | 'error';
  progress: number;
  error: string | null;
}

interface Details {
  kind: PodcastKind;
  title: string;
  description: string;
  share: boolean;
}

interface UploadState extends Details {
  /** The series the files are added to; null for a new podcast. */
  target: string | null;
  cover: Blob | null;
  coverPreviewUrl: string | null;
  files: PartFile[];
  /** `failed`: a file or saving went wrong; `start` carries on from there. */
  phase: 'editing' | 'uploading' | 'saving' | 'failed';
  error: string | null;
  /** The podcast that was just saved, until someone has been told (usePodcastUploads). */
  finished: { id: string; title: string; added: number | null } | null;

  /** Starts a fresh form for a new podcast (null) or for more parts of a series. */
  setTarget: (podcastId: string | null) => void;
  setDetails: (patch: Partial<Details>) => void;
  setCover: (image: Blob) => void;
  addFiles: (files: File[], maxMb: number) => Promise<void>;
  updateFile: (key: string, patch: Partial<Pick<PartFile, 'title' | 'description'>>) => void;
  removeFile: (key: string) => void;
  moveFile: (from: number, to: number) => void;
  /** Uploads what isn't uploaded yet, then saves. */
  start: (owner: SongOwner) => void;
  cancel: () => void;
  reset: () => void;
  dismissFinished: () => void;
}

/** How many files upload at the same time. */
const CONCURRENCY = 2;

const EMPTY = {
  target: null,
  kind: 'series' as const,
  title: '',
  description: '',
  share: false,
  cover: null,
  coverPreviewUrl: null,
  files: [],
  phase: 'editing' as const,
  error: null,
};

export const isBusy = (s: Pick<UploadState, 'phase'>): boolean =>
  s.phase === 'uploading' || s.phase === 'saving';

export function canStart(s: UploadState): boolean {
  return (
    !isBusy(s) &&
    s.files.length > 0 &&
    s.files.every((f) => !f.tooBig && !f.reading) &&
    (s.target !== null || (s.title.trim() !== '' && (s.kind === 'series' || s.files.length === 1)))
  );
}

/** Files that are on Cloudinary but not saved yet, by file key ("cover" for the cover). */
const results = new Map<string, CloudinaryResult>();
const waves = new Map<string, string | null>();
let controller: AbortController | null = null;
let nextKey = 1;

/** Removes an upload that won't be used. Best effort: the token works for about ten minutes. */
function discard(key: string): void {
  const token = results.get(key)?.delete_token;
  results.delete(key);
  waves.delete(key);
  if (token) void deleteByToken(token);
}

export const usePodcastUpload = create<UploadState>((set, get) => {
  const patchFile = (key: string, patch: Partial<PartFile>) =>
    set((s) => ({ files: s.files.map((f) => (f.key === key ? { ...f, ...patch } : f)) }));

  async function readTags(part: PartFile) {
    const meta = await extractMetadata(part.file);
    const now = get().files.find((f) => f.key === part.key);
    if (!now) return;
    const tagged = meta.title !== titleFromFileName(part.file.name);
    patchFile(part.key, {
      // Not over something typed while the tags were being read.
      ...(tagged && now.title === part.title && { title: meta.title }),
      durationSec: meta.durationSec,
      reading: false,
    });
    if (meta.cover && !get().cover && get().target === null) get().setCover(meta.cover);
  }

  async function uploadFile(part: PartFile, owner: SongOwner, signal: AbortSignal) {
    patchFile(part.key, { status: 'uploading', progress: 0, error: null });
    try {
      const [result, wave] = await Promise.all([
        uploadToCloudinary(part.file, {
          resourceType: 'video',
          folder: `strum/podcasts/${owner.uid}`,
          filename: part.file.name,
          tags: ['strum', 'podcast', owner.uid],
          context: { title: part.title },
          onProgress: (progress) => !signal.aborted && patchFile(part.key, { progress }),
          signal,
        }),
        readWave(part.file).catch(() => null),
      ]);
      results.set(part.key, result);
      waves.set(part.key, wave);
      if (signal.aborted) discard(part.key);
      else patchFile(part.key, { status: 'uploaded', progress: 100 });
    } catch (err) {
      if (signal.aborted) return;
      const error = err instanceof Error && err.message ? err.message : 'Upload failed.';
      patchFile(part.key, { status: 'error', error });
    }
  }

  async function uploadCover(owner: SongOwner, signal: AbortSignal) {
    const { cover, title } = get();
    if (!cover || results.has('cover')) return;
    const result = await uploadToCloudinary(cover, {
      resourceType: 'image',
      folder: `strum/covers/${owner.uid}`,
      filename: 'cover',
      tags: ['strum', 'podcast', owner.uid],
      context: { title },
      signal,
    });
    results.set('cover', result);
    if (signal.aborted) discard('cover');
  }

  function toEpisode(part: PartFile, singleTitle: string | null): Episode {
    const audio = results.get(part.key) as CloudinaryResult;
    return {
      id: crypto.randomUUID(),
      title: singleTitle ?? (part.title.trim() || episodeTitle(part.file.name)),
      description: singleTitle === null ? part.description.trim() || null : null,
      durationSec: audio.duration ?? part.durationSec,
      cloudinaryPublicId: audio.public_id,
      audioUrl: audio.secure_url,
      format: audio.format,
      bytes: audio.bytes,
      wave: waves.get(part.key) ?? null,
    };
  }

  async function save(owner: SongOwner): Promise<UploadState['finished']> {
    const s = get();
    const single = s.target === null && s.kind === 'single';
    const episodes = s.files.map((f) => toEpisode(f, single ? s.title.trim() : null));
    if (s.target !== null) {
      // As it is now: it may have been changed while the files were uploading.
      const podcast = findPodcast(s.target);
      if (!podcast || podcast.owner) throw new Error('The series is gone');
      await updatePodcast(owner, podcast, { episodes: [...podcast.episodes, ...episodes] });
      return { id: podcast.id, title: podcast.title, added: episodes.length };
    }
    const cover = results.get('cover');
    const title = s.title.trim();
    const content = {
      kind: s.kind,
      title,
      description: s.description.trim() || null,
      coverPublicId: cover?.public_id ?? null,
      coverUrl: cover?.secure_url ?? null,
      episodes,
    };
    return { id: await createPodcast(owner, content, s.share), title, added: null };
  }

  async function run(owner: SongOwner, signal: AbortSignal) {
    const waiting = get().files.filter((f) => f.status !== 'uploaded');
    const worker = async () => {
      for (let part = waiting.shift(); part && !signal.aborted; part = waiting.shift()) {
        await uploadFile(part, owner, signal);
      }
    };
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    if (signal.aborted) return;
    const failed = get().files.filter((f) => f.status === 'error').length;
    if (failed > 0) {
      const what = failed === 1 ? "One file didn't upload." : `${failed} files didn't upload.`;
      set({ phase: 'failed', error: `${what} Try again to upload only what is missing.` });
      return;
    }
    set({ phase: 'saving' });
    try {
      await uploadCover(owner, signal);
      if (signal.aborted) return;
      const finished = await save(owner);
      results.clear(); // Saved: these files are in use now.
      get().reset();
      set({ finished });
    } catch {
      if (signal.aborted) return;
      set({
        phase: 'failed',
        error: "Couldn't save the podcast. Your files are uploaded; try again.",
      });
    }
  }

  return {
    ...EMPTY,
    finished: null,

    setTarget: (target) => {
      if (isBusy(get()) || get().target === target) return;
      get().reset();
      set({ target });
    },

    setDetails: (patch) => set(patch),

    setCover: (image) => {
      const { coverPreviewUrl } = get();
      if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
      discard('cover');
      set({ cover: image, coverPreviewUrl: URL.createObjectURL(image) });
    },

    addFiles: async (files, maxMb) => {
      const audio = files.filter((file) => {
        if (isAudioFile(file)) return true;
        toast.error(
          `"${file.name}" isn't an audio file. Supported: ${AUDIO_EXTENSIONS.join(', ')}.`,
        );
        return false;
      });
      const { target, files: before } = get();
      const has = before.length + (target ? (findPodcast(target)?.episodes.length ?? 0) : 0);
      const fits = inListeningOrder(audio).slice(0, Math.max(0, MAX_EPISODES - has));
      if (fits.length < audio.length) {
        toast.error(`A series can have up to ${MAX_EPISODES} parts.`);
      }
      const parts = fits.map((file): PartFile => ({
        key: `part-${nextKey++}`,
        file,
        title: episodeTitle(file.name),
        description: '',
        durationSec: 0,
        reading: true,
        tooBig: file.size > maxMb * 1024 * 1024,
        status: 'waiting',
        progress: 0,
        error: null,
      }));
      set((s) => ({ files: [...s.files, ...parts] }));
      await Promise.all(parts.map(readTags));
    },

    updateFile: (key, patch) => patchFile(key, patch),

    removeFile: (key) => {
      discard(key);
      set((s) => ({ files: s.files.filter((f) => f.key !== key) }));
    },

    moveFile: (from, to) => set((s) => ({ files: moveIndex(s.files, from, to) })),

    start: (owner) => {
      if (!canStart(get())) return;
      controller = new AbortController();
      set({ phase: 'uploading', error: null });
      void run(owner, controller.signal);
    },

    cancel: () => {
      // Not while saving: the files may be in use by then.
      if (get().phase !== 'uploading') return;
      controller?.abort();
      get().files.forEach((f) => discard(f.key));
      discard('cover');
      set((s) => ({
        phase: 'editing',
        error: null,
        files: s.files.map((f) => ({ ...f, status: 'waiting', progress: 0, error: null })),
      }));
    },

    reset: () => {
      controller?.abort();
      controller = null;
      [...results.keys()].forEach(discard);
      waves.clear();
      const { coverPreviewUrl } = get();
      if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
      set(EMPTY);
    },

    dismissFinished: () => set({ finished: null }),
  };
});
