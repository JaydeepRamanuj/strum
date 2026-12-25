import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from './AppRoutes';
import { ConfigErrorScreen } from '@/components/ConfigErrorScreen';
import type { AuthContextValue } from '@/features/auth/AuthContext';
import { useDownloadsStore, type DownloadEntry } from '@/features/offline/downloadsStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { FakeAuthProvider, fakeAuth } from '@/test/fakeAuth';

vi.mock('@/features/player/playerApi', () => ({
  loadLastQueue: () => Promise.resolve(null),
  saveLastQueue: () => Promise.resolve(),
}));

// Discover (friends' public songs): none, so Firebase stays out of this test.
vi.mock('@/features/discover/publicSongApi', () => ({
  subscribePublicSongs: (onNext: (songs: []) => void) => {
    onNext([]);
    return () => undefined;
  },
}));

// Public playlists: none, so Firebase stays out of this test.
vi.mock('@/features/discover/publicPlaylistApi', () => ({
  subscribePublicPlaylists: (onNext: (playlists: []) => void) => {
    onNext([]);
    return () => undefined;
  },
}));

// Pinned playlists: none, so Firebase stays out of this test.
vi.mock('@/features/discover/pinApi', () => ({
  setPinned: () => Promise.resolve(),
  subscribePinnedIds: (_uid: string, onNext: (ids: []) => void) => {
    onNext([]);
    return () => undefined;
  },
}));

// Podcasts: none yet.
vi.mock('@/features/podcasts/podcastApi', () => {
  const none = (value: unknown) => (onNext: (value: unknown) => void) => {
    onNext(value);
    return () => undefined;
  };
  return {
    subscribePodcasts: (_uid: string, onNext: (v: unknown) => void) => none([])(onNext),
    subscribePublicPodcasts: none([]),
    subscribeProgress: (_uid: string, onNext: (v: unknown) => void) => none({})(onNext),
  };
});

// Rooms: none yet, and the clock is never compared with a server.
vi.mock('@/features/rooms/clockApi', () => ({
  writeClock: () => Promise.reject(new Error('offline')),
}));
vi.mock('@/features/rooms/roomApi', () => ({
  subscribeRooms: (onNext: (rooms: []) => void) => {
    onNext([]);
    return () => undefined;
  },
  subscribeRoom: (_id: string, onNext: (room: null) => void) => {
    onNext(null);
    return () => undefined;
  },
  subscribeRequests: () => () => undefined,
  subscribeListeners: () => () => undefined,
}));

// Play stats: no plays yet, and recording one goes nowhere.
vi.mock('@/features/stats/playStatsApi', () => ({
  recordPlay: () => Promise.resolve(),
  subscribePlayStats: (_uid: string, _by: string, onNext: (stats: []) => void) => {
    onNext([]);
    return () => undefined;
  },
}));

// Trending: nobody played anything this week.
vi.mock('@/features/stats/trendingApi', () => ({
  recordTrendingPlay: () => Promise.resolve(),
  subscribeTrending: (onNext: (days: []) => void) => {
    onNext([]);
    return () => undefined;
  },
}));

// Keeps Firebase out of this test: the library/upload pages read songs through songApi.
vi.mock('@/features/library/songApi', () => ({
  subscribeSongs: (_uid: string, _deleted: boolean, onNext: (songs: []) => void) => {
    onNext([]);
    return () => undefined;
  },
  addSong: () => Promise.resolve(''),
  updateSongInfo: () => Promise.resolve(),
  softDeleteSongs: () => Promise.resolve(),
  restoreSongs: () => Promise.resolve(),
  hardDeleteSongs: () => Promise.resolve(),
  setSongsPublic: () => Promise.resolve({ changed: [], duplicates: [] }),
  adminUpdateSongInfo: () => Promise.resolve(),
  rebuildDuplicateIndex: () => Promise.resolve({ claimed: 0, failed: 0, duplicates: [] }),
}));

// Playlists and folders: one fixture each so the playlist and folder routes have real headings.
vi.mock('@/features/playlists/playlistApi', () => ({
  subscribePlaylists: (_uid: string, onNext: (p: unknown[]) => void) => {
    onNext([
      {
        id: 'p1',
        name: 'Road trip',
        description: null,
        coverUrl: null,
        folderId: null,
        songIds: [],
        isPublic: false,
        collaborative: false,
        addedBy: {},
        createdAt: null,
        updatedAt: null,
      },
    ]);
    return () => undefined;
  },
  addSongs: () => Promise.resolve(),
  createPlaylist: () => Promise.resolve(''),
  renamePlaylist: () => Promise.resolve(),
  setDescription: () => Promise.resolve(),
  removeSong: () => Promise.resolve(),
  reorderSongs: () => Promise.resolve(),
  movePlaylist: () => Promise.resolve(),
  deletePlaylist: () => Promise.resolve(),
  duplicatePlaylist: () => Promise.resolve(''),
  applyPublishPlan: () => Promise.resolve(),
  publishPlaylist: () => Promise.resolve(),
  unpublishPlaylist: () => Promise.resolve(),
  setCollaborative: () => Promise.resolve(),
  contributeSongs: () => Promise.resolve(),
  removeContribution: () => Promise.resolve(),
}));

vi.mock('@/features/folders/folderApi', () => ({
  subscribeFolders: (_uid: string, onNext: (f: unknown[]) => void) => {
    onNext([{ id: 'f1', name: 'Workout', parentId: null, order: 0, createdAt: null }]);
    return () => undefined;
  },
  createFolder: () => Promise.resolve(''),
  renameFolder: () => Promise.resolve(),
  moveFolder: () => Promise.resolve(),
  reorderFolders: () => Promise.resolve(),
  deleteFolder: () => Promise.resolve(),
}));

// Invites: admin checks and lists are stubbed; the forms are only rendered on demand.
vi.mock('@/features/invites/inviteApi', () => ({
  isEmailAdmin: () => Promise.resolve(false),
  createInvite: () => Promise.resolve('ABCDEFGHJKLM'),
  subscribeInvites: (onNext: (i: unknown[]) => void) => {
    onNext([]);
    return () => undefined;
  },
  subscribeFriends: (onNext: (f: unknown[]) => void) => {
    onNext([]);
    return () => undefined;
  },
  redeemInvite: () => Promise.resolve(),
  revokeInvite: () => Promise.resolve(),
  removeFriend: () => Promise.resolve(),
}));

function renderAt(path: string, auth: AuthContextValue = fakeAuth()) {
  return render(
    <FakeAuthProvider value={auth}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </FakeAuthProvider>,
  );
}

describe('app shell (signed in)', () => {
  it.each([
    ['/', 'Home'],
    ['/library', 'Library'],
    ['/upload', 'Upload'],
    ['/search', 'Search'],
    ['/discover', 'Discover'],
    ['/rooms', 'Rooms'],
    ['/podcasts', 'Podcasts'],
    ['/podcasts/upload', 'Upload'],
    ['/trending', 'Trending'],
    ['/top', 'Trending'],
    ['/playlist/p1', 'Road trip'],
    ['/folder/f1', 'Workout'],
    ['/now-playing', 'Nothing playing'],
    ['/nope', 'Page not found'],
  ])('renders %s', async (path, heading) => {
    renderAt(path);
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
  });

  it('switches Discover between songs, playlists and artists', async () => {
    renderAt('/discover');
    expect(await screen.findByRole('heading', { name: 'Nothing shared yet' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Playlists' }));
    expect(screen.getByRole('heading', { name: 'No public playlists yet' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Artists' }));
    expect(screen.getByRole('heading', { name: 'No artists yet' })).toBeInTheDocument();
  });

  it('opens the tab named in the address', async () => {
    renderAt('/discover?tab=artists');
    expect(await screen.findByRole('tab', { name: 'Artists' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('says so when a shared playlist or artist is gone', async () => {
    renderAt('/discover/playlist/nope');
    expect(
      await screen.findByRole('heading', { name: "This playlist isn't shared any more" }),
    ).toBeInTheDocument();
  });

  it('says so when a podcast is gone', async () => {
    renderAt('/podcast/nope');
    expect(
      await screen.findByRole('heading', { name: "This podcast isn't here any more" }),
    ).toBeInTheDocument();
  });

  it('says so when a room is gone', async () => {
    renderAt('/rooms/nope');
    expect(
      await screen.findByRole('heading', { name: "This room doesn't exist any more" }),
    ).toBeInTheDocument();
  });

  it('says so when an artist has no public songs', async () => {
    renderAt('/discover/artist/nobody');
    expect(
      await screen.findByRole('heading', { name: 'No public songs by this artist' }),
    ).toBeInTheDocument();
  });

  it('gives Now Playing the whole page, with the queue one click away', async () => {
    usePlayerStore.setState({ queueOpen: true });
    renderAt('/now-playing');
    expect(await screen.findByRole('heading', { name: 'Nothing playing' })).toBeInTheDocument();
    expect(screen.queryByRole('complementary', { name: 'Queue' })).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: 'Show queue' })[0]);
    expect(screen.getByRole('complementary', { name: 'Queue' })).toBeInTheDocument();

    // The panel next to the other pages is as the user left it.
    fireEvent.click(screen.getAllByRole('button', { name: 'Hide queue' })[0]);
    expect(usePlayerStore.getState().queueOpen).toBe(true);
    usePlayerStore.setState({ queueOpen: false });
  });

  it('offers downloads on Home when offline, but only if there are any', async () => {
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const { unmount } = renderAt('/');
    expect(await screen.findByRole('heading', { name: 'Home' })).toBeInTheDocument();
    expect(screen.queryByText(/These still play/)).not.toBeInTheDocument();
    unmount();

    useDownloadsStore.setState({ entries: { s1: { song: { id: 's1' } } as DownloadEntry } });
    renderAt('/');
    expect(await screen.findByText(/These still play/)).toBeInTheDocument();
    useDownloadsStore.setState({ entries: {} });
    onLine.mockRestore();
  });

  it('navigates via the main nav', async () => {
    renderAt('/');
    // Sidebar and tab bar both render in jsdom (visibility is CSS-only); use the first.
    fireEvent.click(screen.getAllByRole('link', { name: 'Library' })[0]);
    expect(await screen.findByRole('heading', { level: 1, name: 'Library' })).toBeInTheDocument();
  });

  it('opens Upload and Downloads from Library, with no tab of their own', async () => {
    renderAt('/library');
    expect(await screen.findByRole('heading', { level: 1, name: 'Library' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Upload' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Downloads' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Downloads' }));
    expect(screen.getByRole('heading', { name: 'No downloads yet' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Upload' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Upload' })).toBeInTheDocument();
  });

  it('sends the old /downloads address to the Library view', async () => {
    renderAt('/downloads');
    expect(await screen.findByRole('heading', { name: 'No downloads yet' })).toBeInTheDocument();
  });

  it('sends the old /top address to the My top songs tab', async () => {
    renderAt('/top');
    expect(await screen.findByRole('tab', { name: 'My top songs' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('sends a signed-in user away from /login', () => {
    renderAt('/login');
    expect(screen.getByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
  });
});

describe('route guard', () => {
  it('shows a loader while auth is loading', () => {
    renderAt('/library', fakeAuth({ status: 'loading', user: null }));
    expect(screen.getByRole('status')).toHaveTextContent('Signing you in');
  });

  it('redirects signed-out users to /login', () => {
    renderAt('/library', fakeAuth({ status: 'signedOut', user: null }));
    expect(screen.getByRole('heading', { level: 1, name: 'Strum' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument();
  });

  it('guards /now-playing too', () => {
    renderAt('/now-playing', fakeAuth({ status: 'signedOut', user: null }));
    expect(screen.getByRole('heading', { level: 1, name: 'Strum' })).toBeInTheDocument();
  });

  it('shows the not-invited screen for non-allowlisted users', () => {
    const auth = fakeAuth({ status: 'notAllowed' });
    renderAt('/', auth);
    expect(
      screen.getByRole('heading', { level: 1, name: "You're not on the list" }),
    ).toBeInTheDocument();
    expect(screen.getByText('asha@example.com')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(auth.signOut).toHaveBeenCalled();
  });

  it('shows a retry screen when the access check failed', () => {
    const auth = fakeAuth({ status: 'error' });
    renderAt('/', auth);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(auth.retry).toHaveBeenCalled();
  });
});

describe('login page', () => {
  it('starts Google sign-in', () => {
    const auth = fakeAuth({ status: 'signedOut', user: null });
    renderAt('/login', auth);
    fireEvent.click(screen.getByRole('button', { name: /continue with google/i }));
    expect(auth.signIn).toHaveBeenCalled();
  });
});

describe('profile menu', () => {
  it('shows name, email and signs out', () => {
    const auth = fakeAuth();
    renderAt('/', auth);
    fireEvent.click(screen.getAllByRole('button', { name: 'Account' })[0]);
    const menu = screen.getByRole('menu').parentElement;
    expect(menu).toHaveTextContent('Asha Test');
    expect(menu).toHaveTextContent('asha@example.com');
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    expect(auth.signOut).toHaveBeenCalled();
  });
});

describe('ConfigErrorScreen', () => {
  it('lists the problems', () => {
    render(<ConfigErrorScreen problems={['VITE_FIREBASE_API_KEY is missing']} />);
    expect(screen.getByText('VITE_FIREBASE_API_KEY is missing')).toBeInTheDocument();
  });
});
