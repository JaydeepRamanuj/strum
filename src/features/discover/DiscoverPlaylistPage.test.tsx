import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeAuthProvider, fakeAuth } from '@/test/fakeAuth';
import { DiscoverPlaylistPage } from './DiscoverPlaylistPage';

const { contributeSongs, removeContribution, applyPublishPlan, state } = vi.hoisted(() => ({
  contributeSongs: vi.fn(() => Promise.resolve()),
  removeContribution: vi.fn(() => Promise.resolve()),
  applyPublishPlan: vi.fn(() => Promise.resolve()),
  state: { collaborative: true, ownerUid: 'u2' },
}));

const song = (id: string, title: string, extra = {}) => ({
  id,
  title,
  artist: `Artist ${id}`,
  album: null,
  durationSec: 180,
  coverUrl: null,
  searchKeywords: [],
  deleted: false,
  isPublic: false,
  dupKey: null,
  ...extra,
});
const pub = (id: string, title: string) =>
  song(id, title, { isPublic: true, owner: { uid: 'u2', name: 'Rahul' }, sharedAtMs: 0 });

vi.mock('@/config/firebase', () => ({ db: {}, auth: {} }));
vi.mock('./pinApi', () => ({ subscribePinnedIds: () => () => undefined, setPinned: vi.fn() }));
vi.mock('@/features/invites/inviteApi', () => ({ isEmailAdmin: () => Promise.resolve(false) }));
vi.mock('@/features/library/songApi', () => ({
  subscribeSongs: (_uid: string, _deleted: boolean, onNext: (s: unknown[]) => void) => {
    onNext([song('priv', 'My demo')]);
    return () => undefined;
  },
}));
vi.mock('./publicSongApi', () => ({
  subscribePublicSongs: (onNext: (s: unknown[]) => void) => {
    onNext([
      pub('s1', 'Added by me'),
      pub('s2', 'By the owner'),
      pub('s3', 'By Meera'),
      pub('s4', 'Spare'),
    ]);
    return () => undefined;
  },
}));
vi.mock('./publicPlaylistApi', () => ({
  subscribePublicPlaylists: (onNext: (p: unknown[]) => void) => {
    onNext([
      {
        id: 'p1',
        ownerUid: state.ownerUid,
        ownerName: 'Rahul',
        name: 'Party',
        description: null,
        coverUrl: null,
        songIds: ['s1', 's2', 's3'],
        collaborative: state.collaborative,
        addedBy: { s1: { uid: 'u1', name: 'Asha Test' }, s3: { uid: 'u3', name: 'Meera' } },
        sharedAtMs: 0,
      },
    ]);
    return () => undefined;
  },
}));
vi.mock('@/features/playlists/playlistApi', () => ({
  subscribePlaylists: () => () => undefined,
  addSongs: vi.fn(),
  createPlaylist: vi.fn(),
  applyPublishPlan,
  contributeSongs,
  removeContribution,
}));

function renderPage() {
  return render(
    <FakeAuthProvider value={fakeAuth()}>
      <MemoryRouter initialEntries={['/discover/playlist/p1']}>
        <Routes>
          <Route path="/discover/playlist/:id" element={<DiscoverPlaylistPage />} />
        </Routes>
      </MemoryRouter>
    </FakeAuthProvider>,
  );
}

const openMenu = (title: string) => {
  fireEvent.click(screen.getByRole('button', { name: `More options for ${title}` }));
  return within(screen.getByRole('menu'));
};

beforeEach(() => {
  vi.clearAllMocks();
  state.collaborative = true;
  state.ownerUid = 'u2';
});

describe('a collaborative playlist seen by a friend', () => {
  it('shows who added each song', () => {
    renderPage();
    expect(screen.getByText(/Added by you/)).toBeInTheDocument();
    expect(screen.getByText(/Added by Meera/)).toBeInTheDocument();
    expect(screen.getByText(/Shared by Rahul$/)).toBeInTheDocument();
  });

  it('lets them remove only the songs they added', async () => {
    renderPage();
    expect(openMenu('By Meera').queryByRole('menuitem', { name: /Remove from/ })).toBeNull();
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(
      openMenu('Added by me').getByRole('menuitem', { name: 'Remove from playlist' }),
    );
    await waitFor(() => expect(removeContribution).toHaveBeenCalledWith('u2', 'p1', 's1'));
  });

  it("adds a friend's public song straight away", async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Add songs' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Add songs' }));
    fireEvent.click(dialog.getByRole('checkbox', { name: /Spare/ }));
    fireEvent.click(dialog.getByRole('button', { name: 'Add 1 song' }));
    await waitFor(() =>
      expect(contributeSongs).toHaveBeenCalledWith({ uid: 'u1', name: 'Asha Test' }, 'u2', 'p1', [
        's4',
      ]),
    );
  });

  it('asks before making a private song public to add it', async () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Add songs' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /My demo/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Add 1 song' }));
    const confirm = await screen.findByRole('button', { name: 'Make public and add' });
    expect(contributeSongs).not.toHaveBeenCalled();
    fireEvent.click(confirm);
    await waitFor(() => expect(contributeSongs).toHaveBeenCalled());
    expect(applyPublishPlan).toHaveBeenCalledBefore(contributeSongs);
  });
});

describe('who can add', () => {
  it('offers nothing when the owner has not turned it on', () => {
    state.collaborative = false;
    renderPage();
    expect(screen.queryByRole('button', { name: 'Add songs' })).toBeNull();
    expect(openMenu('Added by me').queryByRole('menuitem', { name: /Remove from/ })).toBeNull();
  });

  it('sends the owner to their own playlist page instead', () => {
    state.ownerUid = 'u1';
    renderPage();
    expect(screen.queryByRole('button', { name: 'Add songs' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Manage in your playlists' })).toBeInTheDocument();
  });
});
