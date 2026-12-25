import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useToastStore } from '@/components/toastStore';
import { episode, series } from '@/test/podcastFixtures';

const cloud = vi.hoisted(() => ({ upload: vi.fn(), remove: vi.fn(() => Promise.resolve(true)) }));
vi.mock('@/features/upload/cloudinaryUpload', () => ({
  uploadToCloudinary: cloud.upload,
  deleteByToken: cloud.remove,
}));
const api = vi.hoisted(() => ({ create: vi.fn(), update: vi.fn() }));
vi.mock('./podcastApi', () => ({ createPodcast: api.create, updatePodcast: api.update }));
vi.mock('@/features/upload/extractMetadata', async (original) => ({
  ...(await original<object>()),
  extractMetadata: (file: File) =>
    Promise.resolve({
      title: file.name.replace(/\.[^.]+$/, ''),
      artist: '',
      album: null,
      durationSec: 60,
      cover: null,
    }),
}));

import { usePodcastStore } from './podcastStore';
import { canStart, usePodcastUpload } from './podcastUpload';

const me = { uid: 'u1', name: 'Asha' };
const store = () => usePodcastUpload.getState();
const file = (name: string, mb = 1) => {
  const f = new File(['x'], name, { type: 'audio/mpeg' });
  Object.defineProperty(f, 'size', { value: mb * 1024 * 1024 });
  return f;
};
const uploaded = (name: string) => ({
  public_id: `pid/${name}`,
  secure_url: `https://res.cloudinary.com/demo/${name}`,
  bytes: 10,
  duration: 61,
  format: 'mp3',
  delete_token: `token/${name}`,
});
const settled = () =>
  vi.waitFor(() => expect(['uploading', 'saving']).not.toContain(store().phase));

beforeEach(async () => {
  vi.clearAllMocks();
  store().reset();
  store().dismissFinished();
  useToastStore.setState({ toasts: [] });
  usePodcastStore.setState({ uid: 'u1', own: [], shared: [], progress: {} });
  cloud.upload.mockImplementation((_f: Blob, o: { filename: string }) =>
    Promise.resolve(uploaded(o.filename)),
  );
  api.create.mockResolvedValue('new1');
  api.update.mockResolvedValue(undefined);
});

describe('uploading a podcast', () => {
  it('creates a series in the order of the file names, with edited titles', async () => {
    await store().addFiles([file('02-two.mp3'), file('01-one.mp3')], 50);
    store().setDetails({ title: ' My series ', description: '', share: true });
    store().updateFile(store().files[1].key, { title: 'Second', description: 'About two' });
    store().start(me);
    await settled();

    const [owner, content, isPublic] = api.create.mock.calls[0];
    expect(owner).toEqual(me);
    expect(isPublic).toBe(true);
    expect(content).toMatchObject({ kind: 'series', title: 'My series', description: null });
    expect(content.episodes).toMatchObject([
      { title: 'One', description: null, durationSec: 61, cloudinaryPublicId: 'pid/01-one.mp3' },
      { title: 'Second', description: 'About two', cloudinaryPublicId: 'pid/02-two.mp3' },
    ]);
    expect(store().finished).toMatchObject({ id: 'new1', title: 'My series' });
    expect(store()).toMatchObject({ files: [], title: '', phase: 'editing' });
  });

  it('gives a single episode the podcast’s title', async () => {
    store().setDetails({ kind: 'single', title: 'Talking in meetings' });
    await store().addFiles([file('rec-001.mp3')], 50);
    store().start(me);
    await settled();
    expect(api.create.mock.calls[0][1]).toMatchObject({
      kind: 'single',
      episodes: [{ title: 'Talking in meetings' }],
    });
  });

  it('won’t start without a title or files, with a file that is too big, or with two files for a single', async () => {
    expect(canStart(store())).toBe(false);
    store().setDetails({ title: 'X' });
    await store().addFiles([file('1.mp3'), file('2.wav', 200)], 50);
    expect(store().files.map((f) => f.tooBig)).toEqual([false, true]);
    expect(canStart(store())).toBe(false);
    store().start(me);
    expect(cloud.upload).not.toHaveBeenCalled();

    store().removeFile(store().files[1].key);
    expect(canStart(store())).toBe(true);
    await store().addFiles([file('3.mp3')], 50);
    store().setDetails({ kind: 'single' });
    expect(canStart(store())).toBe(false);
  });

  it('refuses files that aren’t audio', async () => {
    const pdf = new File(['x'], 'notes.pdf', { type: 'application/pdf' });
    await store().addFiles([pdf], 50);
    expect(store().files).toEqual([]);
    expect(useToastStore.getState().toasts[0].message).toContain('notes.pdf');
  });

  it('uploads only the failed file again', async () => {
    store().setDetails({ title: 'X' });
    await store().addFiles([file('1.mp3'), file('2.mp3')], 50);
    cloud.upload.mockImplementationOnce(() => Promise.reject(new Error('Network problem.')));
    store().start(me);
    await settled();
    expect(store()).toMatchObject({ phase: 'failed' });
    expect(store().files.map((f) => f.status)).toEqual(['error', 'uploaded']);
    expect(api.create).not.toHaveBeenCalled();

    cloud.upload.mockClear();
    store().start(me);
    await settled();
    expect(cloud.upload).toHaveBeenCalledTimes(1);
    expect(api.create.mock.calls[0][1].episodes).toHaveLength(2);
  });

  it('keeps the uploads when saving fails, and only saves again', async () => {
    store().setDetails({ title: 'X' });
    await store().addFiles([file('1.mp3')], 50);
    api.create.mockRejectedValueOnce(new Error('permission'));
    store().start(me);
    await settled();
    expect(store()).toMatchObject({ phase: 'failed' });
    expect(store().error).toContain("Couldn't save");
    cloud.upload.mockClear();
    store().start(me);
    await settled();
    expect(cloud.upload).not.toHaveBeenCalled();
    expect(store().finished?.id).toBe('new1');
  });

  it('cancels, and removes what was already uploaded', async () => {
    store().setDetails({ title: 'X' });
    await store().addFiles([file('1.mp3'), file('2.mp3')], 50);
    cloud.upload.mockImplementationOnce(() => Promise.resolve(uploaded('1.mp3')));
    cloud.upload.mockImplementationOnce(
      (_f: Blob, o: { signal: AbortSignal }) =>
        new Promise((_, reject) =>
          o.signal.addEventListener('abort', () => reject(new DOMException('x', 'AbortError'))),
        ),
    );
    store().start(me);
    await vi.waitFor(() => expect(store().files[0].status).toBe('uploaded'));
    store().cancel();
    expect(store().phase).toBe('editing');
    expect(store().files.map((f) => f.status)).toEqual(['waiting', 'waiting']);
    expect(cloud.remove).toHaveBeenCalledWith('token/1.mp3');
    await Promise.resolve();
    expect(api.create).not.toHaveBeenCalled();
  });

  it('adds parts after the ones a series has by then', async () => {
    const mine = series(['a'], { id: 'w9' });
    usePodcastStore.setState({ own: [mine] });
    store().setTarget('w9');
    await store().addFiles([file('2.mp3')], 50);
    store().start(me);
    // Reordered or extended while the upload was running.
    const latest = { ...mine, episodes: [episode('a'), episode('b')] };
    usePodcastStore.setState({ own: [latest] });
    await settled();
    const [, podcast, patch] = api.update.mock.calls[0];
    expect(podcast).toBe(latest);
    expect(patch.episodes.map((e: { title: string }) => e.title)).toEqual([
      'Episode a',
      'Episode b',
      '2',
    ]);
    expect(store().finished).toMatchObject({ id: 'w9', added: 1 });
  });
});
