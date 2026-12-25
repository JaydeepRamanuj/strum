import { beforeEach, describe, expect, it, vi } from 'vitest';
import { contributeSongs, removeContribution, setCollaborative } from './playlistApi';

const { batches, docs } = vi.hoisted(() => ({
  batches: [] as { path: string; data: Record<string, unknown> }[][],
  docs: {} as Record<string, unknown>,
}));

vi.mock('@/config/firebase', () => ({ db: {} }));
vi.mock('@/features/library/songApi', () => ({ setSongsPublic: vi.fn() }));
vi.mock('firebase/firestore', () => ({
  doc: (_db: unknown, ...path: string[]) => ({ path: path.join('/') }),
  collection: () => ({}),
  getDoc: (ref: { path: string }) => Promise.resolve({ data: () => docs[ref.path] }),
  arrayUnion: (...v: string[]) => ({ union: v }),
  arrayRemove: (...v: string[]) => ({ remove: v }),
  deleteField: () => 'DELETE',
  serverTimestamp: () => 'NOW',
  writeBatch: () => {
    const writes: { path: string; data: Record<string, unknown> }[] = [];
    return {
      update: (ref: { path: string }, data: Record<string, unknown>) =>
        writes.push({ path: ref.path, data }),
      commit: () => {
        batches.push(writes);
        return Promise.resolve();
      },
    };
  },
}));

beforeEach(() => {
  batches.length = 0;
});

const BOTH = ['users/owner/playlists/p1', 'publicPlaylists/p1'];

describe("a friend's changes to a collaborative playlist", () => {
  it('adds one song per batch, the same in both documents, marked with who added it', async () => {
    await contributeSongs({ uid: 'me', name: 'Asha' }, 'owner', 'p1', ['s1', 's2']);
    expect(batches).toHaveLength(2);
    batches.forEach((writes, i) => {
      const id = `s${i + 1}`;
      expect(writes.map((w) => w.path)).toEqual(BOTH);
      for (const w of writes) {
        expect(w.data).toEqual({
          songIds: { union: [id] },
          [`addedBy.${id}`]: { uid: 'me', name: 'Asha' },
          lastSongId: id,
          updatedAt: 'NOW',
        });
      }
    });
  });

  it('removes a song and its mark from both documents', async () => {
    await removeContribution('owner', 'p1', 's1');
    expect(batches[0].map((w) => w.path)).toEqual(BOTH);
    expect(batches[0][0].data).toEqual({
      songIds: { remove: ['s1'] },
      'addedBy.s1': 'DELETE',
      lastSongId: 's1',
      updatedAt: 'NOW',
    });
    expect(batches[0][1].data).toEqual(batches[0][0].data);
  });
});

describe('setCollaborative', () => {
  it('changes a public playlist and its copy together', async () => {
    docs['users/owner/playlists/p1'] = { isPublic: true };
    await setCollaborative('owner', 'p1', true);
    expect(batches[0].map((w) => w.path)).toEqual(BOTH);
    expect(batches[0].every((w) => w.data.collaborative === true)).toBe(true);
  });
});
