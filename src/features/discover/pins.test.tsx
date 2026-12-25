import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useToastStore } from '@/components/toastStore';
import { FakeAuthProvider, fakeAuth } from '@/test/fakeAuth';
import type { Song } from '@/types/song';
import { DiscoverPlaylistsTab } from './DiscoverPlaylistsTab';
import { PinnedLibrarySection } from './PinnedLibrarySection';
import { resolvePinned } from './pins';
import type { PublicPlaylist } from './publicPlaylists';
import { SidebarPinned } from './SidebarPinned';

const { setPinned, pins, data } = vi.hoisted(() => ({
  setPinned: vi.fn(() => Promise.resolve()),
  pins: { emit: null as ((ids: string[]) => void) | null, initial: [] as string[] },
  data: { playlists: [] as unknown[] },
}));

vi.mock('@/config/firebase', () => ({ db: {}, auth: {} }));
vi.mock('./pinApi', () => ({
  setPinned,
  subscribePinnedIds: (_uid: string, onNext: (ids: string[]) => void) => {
    pins.emit = onNext;
    onNext(pins.initial);
    return () => undefined;
  },
}));
vi.mock('./publicPlaylistApi', () => ({
  subscribePublicPlaylists: (onNext: (p: unknown[]) => void) => {
    onNext(data.playlists);
    return () => undefined;
  },
}));
vi.mock('./publicSongApi', () => ({
  subscribePublicSongs: (onNext: (s: unknown[]) => void) => {
    onNext([{ id: 's1', title: 'One', owner: { uid: 'u2', name: 'Rahul' } }]);
    return () => undefined;
  },
}));

const playlist = (
  id: string,
  name: string,
  extra: Partial<PublicPlaylist> = {},
): PublicPlaylist => ({
  id,
  name,
  ownerUid: 'u2',
  ownerName: 'Rahul',
  description: null,
  coverUrl: null,
  songIds: ['s1'],
  collaborative: false,
  addedBy: {},
  sharedAtMs: 0,
  ...extra,
});

const show = (ui: React.ReactNode) =>
  render(
    <FakeAuthProvider value={fakeAuth()}>
      <MemoryRouter>{ui}</MemoryRouter>
    </FakeAuthProvider>,
  );

beforeEach(() => {
  setPinned.mockClear();
  pins.initial = [];
  data.playlists = [
    playlist('a', 'Gym'),
    playlist('b', 'Chill'),
    playlist('mine', 'My mix', { ownerUid: 'u1' }),
  ];
  useToastStore.setState({ toasts: [] });
});

describe('resolvePinned', () => {
  const songs = [{ id: 's1' } as Song];

  it('keeps the order they were pinned in', () => {
    const list = resolvePinned(['b', 'a'], [playlist('a', 'Gym'), playlist('b', 'Chill')], songs);
    expect(list.map((p) => p.playlist.id)).toEqual(['b', 'a']);
  });

  it('hides a playlist that is no longer shared or has nothing left to play', () => {
    const list = resolvePinned(
      ['gone', 'empty', 'a'],
      [playlist('a', 'Gym'), playlist('empty', 'Empty', { songIds: ['private'] })],
      songs,
    );
    expect(list.map((p) => p.playlist.id)).toEqual(['a']);
  });
});

describe('pinning from Discover', () => {
  it("pins a friend's playlist, with no pin button on your own", async () => {
    show(<DiscoverPlaylistsTab />);
    expect(screen.getByText('My mix')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pin My mix' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Pin Gym' }));
    await waitFor(() => expect(setPinned).toHaveBeenCalledWith('u1', 'a', true));
  });

  it('unpins one that is pinned', async () => {
    pins.initial = ['a'];
    show(<DiscoverPlaylistsTab />);
    fireEvent.click(screen.getByRole('button', { name: 'Unpin Gym' }));
    await waitFor(() => expect(setPinned).toHaveBeenCalledWith('u1', 'a', false));
  });

  it('says so when the pin was not saved', async () => {
    setPinned.mockRejectedValueOnce(new Error('unavailable'));
    show(<DiscoverPlaylistsTab />);
    fireEvent.click(screen.getByRole('button', { name: 'Pin Gym' }));
    await waitFor(() =>
      expect(useToastStore.getState().toasts.map((t) => t.message)).toContain(
        "Couldn't pin “Gym”. Try again.",
      ),
    );
  });
});

describe('where pins show', () => {
  it('lists them in the sidebar and follows changes', () => {
    pins.initial = ['b'];
    show(<SidebarPinned />);
    const section = screen.getByRole('region', { name: 'Pinned' });
    expect(within(section).getByRole('link', { name: 'Chill' })).toHaveAttribute(
      'href',
      '/discover/playlist/b',
    );
    act(() => pins.emit?.(['b', 'a']));
    expect(
      within(section)
        .getAllByRole('link')
        .map((l) => l.getAttribute('href')),
    ).toEqual(['/discover/playlist/b', '/discover/playlist/a']);
    fireEvent.click(within(section).getByRole('button', { name: 'Unpin Chill' }));
    expect(setPinned).toHaveBeenCalledWith('u1', 'b', false);
  });

  it('shows no Pinned group without pins, or when none are shared any more', () => {
    const { unmount } = show(<SidebarPinned />);
    expect(screen.queryByRole('region', { name: 'Pinned' })).not.toBeInTheDocument();
    unmount();
    pins.initial = ['gone'];
    show(<SidebarPinned />);
    expect(screen.queryByRole('region', { name: 'Pinned' })).not.toBeInTheDocument();
  });

  it('lists them as cards in Library', () => {
    pins.initial = ['a'];
    show(<PinnedLibrarySection />);
    expect(screen.getByRole('link', { name: /Gym/ })).toHaveTextContent('Rahul, 1 song');
  });
});
