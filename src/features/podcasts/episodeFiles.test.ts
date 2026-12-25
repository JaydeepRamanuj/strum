import { describe, expect, it } from 'vitest';
import { episodeTitle, inListeningOrder, moveIndex } from './episodeFiles';

const file = (name: string) => new File(['x'], name, { type: 'audio/mpeg' });

describe('episodeTitle', () => {
  it.each([
    ['01-one-server.mp3', 'One server'],
    ['Part 3 - Agents and tools.mp3', 'Agents and tools'],
    ['ep02_the_load_balancer.m4a', 'The load balancer'],
    ['Episode 4: Queues.wav', 'Queues'],
    ['How it learns.mp3', 'How it learns'],
    // Nothing would be left, or the number is part of the name.
    ['Part 3.mp3', 'Part 3'],
    ['07.mp3', '07'],
    ['2026 in review.mp3', '2026 in review'],
    ['3 ways to learn.mp3', '3 ways to learn'],
  ])('%s → %s', (name, title) => expect(episodeTitle(name)).toBe(title));
});

describe('inListeningOrder', () => {
  it('sorts by the numbers in the names, so 10 comes after 2', () => {
    const names = ['part 10.mp3', 'part 2.mp3', 'part 1.mp3'];
    expect(inListeningOrder(names.map(file)).map((f) => f.name)).toEqual([
      'part 1.mp3',
      'part 2.mp3',
      'part 10.mp3',
    ]);
  });
});

describe('moveIndex', () => {
  it('moves an item and leaves the original alone', () => {
    const list = ['a', 'b', 'c'];
    expect(moveIndex(list, 0, 2)).toEqual(['b', 'c', 'a']);
    expect(list).toEqual(['a', 'b', 'c']);
  });
});
