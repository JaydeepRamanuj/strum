import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useDownloadsStore } from '@/features/offline/downloadsStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { FakeAuthProvider, fakeAuth } from '@/test/fakeAuth';
import { episode, progress, series } from '@/test/podcastFixtures';
import type { Podcast } from '@/types/podcast';

const api = vi.hoisted(() => ({
  updatePodcast: vi.fn(() => Promise.resolve()),
  saveEpisodeProgress: vi.fn(() => Promise.resolve()),
  replaceProgress: vi.fn(() => Promise.resolve()),
}));
vi.mock('./podcastApi', () => api);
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

import { episodeSongs } from './episodeSongs';
import { PodcastPage } from './PodcastPage';
import { usePodcastStore } from './podcastStore';

const owner = { uid: 'u2', name: 'Meera' };

function show(podcast: Podcast, heard = {}) {
  usePodcastStore.setState({
    uid: 'u1',
    own: podcast.owner ? [] : [podcast],
    shared: podcast.owner ? [podcast] : [],
    progress: heard,
  });
  render(
    <FakeAuthProvider value={fakeAuth()}>
      <MemoryRouter initialEntries={[`/podcast/${podcast.id}`]}>
        <Routes>
          <Route path="/podcast/:id" element={<PodcastPage />} />
          <Route path="/podcasts" element={<p>All podcasts</p>} />
        </Routes>
      </MemoryRouter>
    </FakeAuthProvider>,
  );
}
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const playing = () => {
  const s = usePlayerStore.getState();
  return s.queue[s.index]?.id;
};
const menu = (label: string, item: string) => {
  fireEvent.click(button(label));
  fireEvent.click(screen.getByRole('menuitem', { name: item }));
};

beforeEach(() => {
  vi.clearAllMocks();
  usePlayerStore.setState({ queue: [], index: 0, isPlaying: false, roomId: null });
});

describe('a series', () => {
  it('continues with the part that was left', () => {
    show(series(['a', 'b', 'c']), { w1: progress({ a: 'done', b: 400 }, 'b') });
    expect(screen.getByText('1 of 3 finished')).toBeInTheDocument();
    expect(screen.getByText('10 min left')).toBeInTheDocument();
    fireEvent.click(button('Continue part 2'));
    expect(playing()).toBe('b');
    expect(usePlayerStore.getState().queue).toHaveLength(3);
    expect(button('Pause')).toBeInTheDocument();
  });

  it('starts with part 1, and points back when a part is skipped', () => {
    show(series(['a', 'b', 'c']));
    expect(button('Start with part 1')).toBeInTheDocument();
    fireEvent.click(button('Play part 3, Episode c'));
    expect(screen.getByText('You skipped ahead to part 3')).toBeInTheDocument();
    fireEvent.click(button('Play part 1'));
    expect(playing()).toBe('a');
    expect(screen.queryByText(/You skipped ahead/)).not.toBeInTheDocument();
  });

  it('offers only listening actions for a friend’s series', () => {
    show(series(['a', 'b'], { owner, isPublic: true }));
    expect(screen.getByText(/By Meera, 2 parts/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add parts' })).not.toBeInTheDocument();
    fireEvent.click(button('More options'));
    const items = within(screen.getByRole('menu')).getAllByRole('menuitem');
    expect(items.map((i) => i.textContent)).toEqual([
      'Start over',
      'Mark all as finished',
      'Download all parts',
    ]);
  });

  it('downloads all parts, and shows what is on this device', () => {
    const download = vi.spyOn(useDownloadsStore.getState(), 'download').mockResolvedValue();
    const podcast = series(['a', 'b', 'c']);
    show(podcast);
    menu('More options', 'Download all parts');
    expect(download).toHaveBeenCalledWith(episodeSongs(podcast));

    const saved = { song: episodeSongs(podcast)[0], bytes: 1, savedAt: 1 };
    act(() => useDownloadsStore.setState({ entries: { a: saved } }));
    expect(screen.getByText('1 of 3 parts downloaded')).toBeInTheDocument();
    fireEvent.click(button('More options for Episode a'));
    expect(screen.getByRole('menuitem', { name: 'Remove download' })).toBeInTheDocument();
    act(() => useDownloadsStore.setState({ entries: {} }));
    download.mockRestore();
  });

  it('shares after asking', async () => {
    show(series(['a', 'b']));
    expect(screen.getByText('Only you can see it')).toBeInTheDocument();
    fireEvent.click(button('Share with friends'));
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Share with friends'));
    expect(api.updatePodcast).toHaveBeenCalledWith(
      { uid: 'u1', name: 'Asha Test' },
      expect.objectContaining({ id: 'w1' }),
      { isPublic: true },
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('keeps a deleted part so that it can be restored', async () => {
    show(series(['a', 'b', 'c']));
    menu('More options for Episode b', 'Delete part');
    fireEvent.click(button('Delete part'));
    expect(api.updatePodcast).toHaveBeenCalledWith(expect.anything(), expect.anything(), {
      episodes: [episode('a'), episode('c')],
      deletedEpisodes: [{ ...episode('b'), index: 1 }],
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('leaves the page when it is deleted', async () => {
    show(series(['a', 'b']));
    menu('More options', 'Delete');
    fireEvent.click(button('Delete series'));
    expect(await screen.findByText('All podcasts')).toBeInTheDocument();
    expect(api.updatePodcast).toHaveBeenCalledWith(expect.anything(), expect.anything(), {
      deleted: true,
    });
  });

  it('marks a part as finished', () => {
    show(series(['a', 'b']));
    menu('More options for Episode a', 'Mark as finished');
    expect(button('Play part 1, Episode a, finished')).toBeInTheDocument();
    expect(button('Continue part 2')).toBeInTheDocument();
  });
});

describe('a single episode', () => {
  it('offers to listen again once it has been heard to the end', () => {
    show(series(['a'], { kind: 'single' }), { w1: progress({ a: 'done' }, 'a') });
    fireEvent.click(button('Listen again'));
    expect(button('Pause')).toBeInTheDocument();
    act(() => usePlayerStore.setState({ isPlaying: false, positionSec: 1000, durationSec: 1000 }));
    expect(button('Listen again')).toBeInTheDocument();
  });

  it('has no parts or order', () => {
    show(series(['a'], { kind: 'single', title: 'Cooking', description: 'All of it.' }));
    expect(screen.getByText('Single episode')).toBeInTheDocument();
    expect(screen.queryByText('Parts, in order')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add parts' })).not.toBeInTheDocument();
    fireEvent.click(button('Play'));
    expect(playing()).toBe('a');
  });
});
