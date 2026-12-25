import { describe, expect, it } from 'vitest';
import { episode, series } from '@/test/podcastFixtures';
import { podcastHits } from './podcastHits';

const cook = series([], {
  id: 'cook',
  title: 'Learning to cook',
  owner: { uid: 'u2', name: 'Rahul' },
  episodes: [episode('k', { title: 'Heat, then salt' })],
});
const salt = series(['a'], { id: 'salt', title: 'Salt roads' });
const ids = (query: string) => podcastHits([cook, salt], query).map((p) => p.id);

describe('podcastHits', () => {
  it('finds a podcast by title, owner and episode, title matches first', () => {
    expect(ids('cook')).toEqual(['cook']);
    expect(ids('rahul')).toEqual(['cook']);
    expect(ids('salt')).toEqual(['salt', 'cook']);
    expect(ids('rahul salt')).toEqual(['cook']);
  });

  it('finds nothing for an empty query or a missing word', () => {
    expect(ids(' ')).toEqual([]);
    expect(ids('salt pepper')).toEqual([]);
  });
});
