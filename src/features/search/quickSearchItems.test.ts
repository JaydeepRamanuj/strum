import { describe, expect, it } from 'vitest';
import type { PublicPlaylist } from '@/features/discover/publicPlaylists';
import { series } from '@/test/podcastFixtures';
import type { Playlist } from '@/types/playlist';
import type { Song } from '@/types/song';
import { QUICK_PAGES, quickSearchItems } from './quickSearchItems';

const song = (title: string, artist = 'Someone') =>
  ({ id: title, title, artist, album: null }) as Song;
const own = [{ id: 'p1', name: 'Rain on glass', songIds: [] }] as unknown as Playlist[];
const shared = [
  { id: 'p1', name: 'Rain on glass', songIds: [] },
  { id: 'p2', name: 'Rainy kitchen', songIds: [] },
] as unknown as PublicPlaylist[];

describe('quickSearchItems', () => {
  it('offers the pages before anything is typed', () => {
    const items = quickSearchItems('', [song('Rain')], own, shared);
    expect(items).toHaveLength(QUICK_PAGES.length);
    expect(items.every((i) => i.kind === 'page')).toBe(true);
  });

  it('puts songs first, then playlists without repeating shared ones, then a full search', () => {
    const items = quickSearchItems('rain', [song('Dust'), song('Second Rain')], own, shared);
    expect(items.map((i) => i.kind)).toEqual(['song', 'playlist', 'playlist', 'search']);
    expect(items.flatMap((i) => (i.kind === 'playlist' ? [i.to] : []))).toEqual([
      '/playlist/p1',
      '/discover/playlist/p2',
    ]);
  });

  it('offers podcasts by title, after playlists, at most three', () => {
    const podcasts = ['Rain 1', 'Rain 2', 'Sun', 'Rain 3', 'Rain 4'].map((title) =>
      series(['a'], { id: title, title }),
    );
    const items = quickSearchItems('rain', [song('Rain')], own, [], podcasts);
    expect(items.map((i) => i.kind)).toEqual([
      'song',
      'playlist',
      'podcast',
      'podcast',
      'podcast',
      'search',
    ]);
  });

  it('needs every word, in any of the texts', () => {
    const songs = [song('Slow Tide', 'Harbour Lights'), song('Slow Boat', 'Paces')];
    const found = quickSearchItems('harbour slow', songs, [], []);
    expect(found.filter((i) => i.kind === 'song')).toHaveLength(1);
  });
});
