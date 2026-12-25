import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeAuthProvider, fakeAuth } from '@/test/fakeAuth';
import type { Song } from '@/types/song';
import { usePlayCounting } from './usePlayCounting';

const { recordPlay, recordTrendingPlay, handler } = vi.hoisted(() => ({
  recordPlay: vi.fn(() => Promise.resolve()),
  recordTrendingPlay: vi.fn(() => Promise.resolve()),
  handler: { current: null as ((song: Song) => void) | null },
}));

vi.mock('./playStatsApi', () => ({ recordPlay }));
vi.mock('./trendingApi', () => ({ recordTrendingPlay }));
vi.mock('@/features/player/playerStore', () => ({
  setPlayCountedHandler: (h: ((song: Song) => void) | null) => {
    handler.current = h;
  },
}));

function Counter() {
  usePlayCounting();
  return null;
}

const renderCounter = () =>
  render(
    <FakeAuthProvider value={fakeAuth()}>
      <Counter />
    </FakeAuthProvider>,
  );

describe('usePlayCounting', () => {
  beforeEach(() => {
    recordPlay.mockClear();
    recordTrendingPlay.mockClear();
  });

  it("counts a public song for the user and for everyone's trending", () => {
    renderCounter();
    handler.current?.({ id: 'mine', isPublic: true } as Song);
    handler.current?.({ id: 'theirs', isPublic: true, owner: { uid: 'u2', name: 'R' } } as Song);
    expect(recordPlay.mock.calls).toEqual([
      ['u1', 'mine'],
      ['u1', 'theirs'],
    ]);
    expect(recordTrendingPlay.mock.calls).toEqual([['mine'], ['theirs']]);
  });

  it('keeps private songs out of trending', () => {
    renderCounter();
    handler.current?.({ id: 'secret', isPublic: false } as Song);
    expect(recordPlay).toHaveBeenCalledWith('u1', 'secret');
    expect(recordTrendingPlay).not.toHaveBeenCalled();
  });

  it('ignores a refused trending count', async () => {
    recordTrendingPlay.mockRejectedValueOnce(new Error('permission-denied'));
    renderCounter();
    handler.current?.({ id: 'mine', isPublic: true } as Song);
    await Promise.resolve();
    expect(recordPlay).toHaveBeenCalledTimes(1);
  });
});
