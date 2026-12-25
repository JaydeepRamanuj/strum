import { describe, expect, it } from 'vitest';
import { episode, series } from '@/test/podcastFixtures';
import { deletedItems, filesOf, podcastBytes, restoredEpisode } from './deletedPodcasts';

const gone = { ...episode('x'), index: 1 };
const cut = series(['a', 'b'], { deletedEpisodes: [gone] });
const whole = series(['c'], {
  id: 'w2',
  deleted: true,
  coverPublicId: 'cover',
  deletedEpisodes: [{ ...episode('d'), index: 0 }],
});

describe('deleted podcasts', () => {
  it('lists whole podcasts, and parts of the ones that still exist', () => {
    expect(
      deletedItems([cut, whole]).map((i) => (i.kind === 'episode' ? i.episode.id : i.podcast.id)),
    ).toEqual(['w2', 'x']);
  });
  it('puts a part back in its place, without the bookkeeping', () => {
    const patch = restoredEpisode(cut, gone);
    expect(patch.episodes?.map((e) => e.id)).toEqual(['a', 'x', 'b']);
    expect(patch.episodes?.[1]).not.toHaveProperty('index');
    expect(patch.deletedEpisodes).toEqual([]);
    expect(restoredEpisode(cut, { ...gone, index: 9 }).episodes?.map((e) => e.id)).toEqual([
      'a',
      'b',
      'x',
    ]);
  });
  it('names every file to remove from Cloudinary', () => {
    expect(filesOf({ kind: 'podcast', podcast: whole })).toEqual(['pid/c', 'pid/d', 'cover']);
    expect(filesOf({ kind: 'episode', podcast: cut, episode: gone })).toEqual(['pid/x']);
  });
  it('adds up the space', () => {
    expect(podcastBytes([cut, whole])).toEqual({ used: 2_000_000, waiting: 3_000_000 });
  });
});
