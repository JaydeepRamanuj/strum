import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { episodeSongs } from '@/features/podcasts/episodeSongs';
import { usePlayerStore } from '@/features/player/playerStore';
import { EMPTY_PODCASTS, usePodcastStore } from '@/features/podcasts/podcastStore';
import { FakeAuthProvider, fakeAuth } from '@/test/fakeAuth';
import { series } from '@/test/podcastFixtures';
import type { Song } from '@/types/song';

vi.mock('@/config/firebase', () => ({ auth: {}, db: {} }));
vi.mock('@/features/podcasts/podcastApi', () => ({
  saveEpisodeProgress: () => Promise.resolve(),
  replaceProgress: () => Promise.resolve(),
}));
vi.mock('@/features/player/audioEngine', () => ({
  MEDIA_ERR_DECODE: 3,
  audioEngine: {
    load: vi.fn(),
    play: vi.fn(),
    pause: vi.fn(),
    seek: vi.fn(),
    setVolume: vi.fn(),
    setMuted: vi.fn(),
    setRate: vi.fn(),
    setNext: vi.fn(),
    hasLocal: () => false,
    subscribe: () => () => undefined,
  },
}));

import { DownloadsList } from './DownloadsList';
import { useDownloadsStore, type DownloadEntry } from './downloadsStore';

const podcast = series(['a', 'b', 'c']);
const parts = episodeSongs(podcast);
const song = {
  ...parts[0],
  id: 's1',
  title: 'A song',
  artist: 'Paces',
  podcast: undefined,
} as Song;

function show(saved: Song[]) {
  const entries = Object.fromEntries(
    saved.map((s, i): [string, DownloadEntry] => [s.id, { song: s, bytes: 1048576, savedAt: i }]),
  );
  useDownloadsStore.setState({ uid: 'u1', entries, progress: {} });
  render(
    <FakeAuthProvider value={fakeAuth()}>
      <MemoryRouter>
        <DownloadsList />
      </MemoryRouter>
    </FakeAuthProvider>,
  );
}
const queue = () => usePlayerStore.getState().queue.map((s) => s.id);
const menuOf = (title: string) => {
  fireEvent.click(screen.getByRole('button', { name: `More options for ${title}` }));
  return within(screen.getByRole('menu'))
    .getAllByRole('menuitem')
    .map((i) => i.textContent);
};

beforeEach(() => {
  usePlayerStore.setState({ queue: [], index: 0, isPlaying: false, roomId: null, shuffle: false });
  usePodcastStore.setState({ ...EMPTY_PODCASTS, uid: 'u1', own: [podcast], shared: [] });
});

describe('downloaded podcasts', () => {
  it('are apart from the songs, which play without them', () => {
    show([parts[2], song, parts[0]]);
    expect(screen.getByText(/1 song and 2 episodes, 3\.0 MB/)).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Downloaded episodes' });
    expect(
      within(list)
        .getAllByRole('button', { name: /^Play/ })
        .map((b) => b.getAttribute('aria-label')),
    ).toEqual(['Play Episode a', 'Play Episode c']);
    fireEvent.click(screen.getByRole('button', { name: 'Play all' }));
    expect(queue()).toEqual(['s1']);
  });

  it('play with the whole series after them, also the parts that aren’t downloaded', () => {
    show([parts[0]]);
    expect(screen.queryByRole('button', { name: 'Play all' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Play Episode a' }));
    expect(queue()).toEqual(['a', 'b', 'c']);
    expect(menuOf('Episode a')).toEqual(['Play', 'Remove download', 'Open podcast']);
  });

  it('still play and can be removed when the podcast is gone', () => {
    usePodcastStore.setState({ own: [] });
    show([parts[0], parts[2]]);
    fireEvent.click(screen.getByRole('button', { name: 'Play Episode c' }));
    expect(queue()).toEqual(['a', 'c']);
    expect(usePlayerStore.getState().index).toBe(1);
    expect(menuOf('Episode a')).toEqual(['Play', 'Remove download', 'Remove all 2 parts']);
    act(() => screen.getByRole('menuitem', { name: 'Remove all 2 parts' }).click());
    expect(screen.getByRole('heading', { name: 'No downloads yet' })).toBeInTheDocument();
  });
});
