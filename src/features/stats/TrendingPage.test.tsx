import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { FakeAuthProvider, fakeAuth } from '@/test/fakeAuth';
import { TrendingPage } from './TrendingPage';

const { song, publicSong } = vi.hoisted(() => {
  const song = (id: string, title: string) => ({
    id,
    title,
    artist: 'Artist',
    album: null,
    durationSec: 180,
    coverUrl: null,
    isPublic: false,
    deleted: false,
  });
  return {
    song,
    publicSong: (id: string, title: string, uid: string, name: string) => ({
      ...song(id, title),
      isPublic: true,
      owner: { uid, name },
      sharedAtMs: 0,
    }),
  };
});

// Keeps Firebase out of the test; every read below is faked.
vi.mock('@/config/firebase', () => ({ db: {}, auth: {} }));
vi.mock('@/features/library/songApi', () => ({
  subscribeSongs: (_uid: string, _deleted: boolean, onNext: (s: unknown[]) => void) => {
    onNext([song('own', 'My private song')]);
    return () => undefined;
  },
}));
vi.mock('@/features/discover/publicSongApi', () => ({
  subscribePublicSongs: (onNext: (s: unknown[]) => void) => {
    onNext([
      publicSong('p1', 'Friend hit', 'u2', 'Rahul'),
      publicSong('p2', 'Shared by me', 'u1', 'Asha Test'),
    ]);
    return () => undefined;
  },
}));
vi.mock('@/features/playlists/playlistApi', () => ({
  subscribePlaylists: () => () => undefined,
}));
vi.mock('@/features/invites/inviteApi', () => ({ isEmailAdmin: () => Promise.resolve(false) }));
vi.mock('./trendingApi', () => ({
  subscribeTrending: (onNext: (days: unknown[]) => void) => {
    onNext([{ p2: 1, own: 50 }, { p1: 4 }]);
    return () => undefined;
  },
}));
vi.mock('./playStatsApi', () => ({
  subscribePlayStats: (_uid: string, by: string, onNext: (s: unknown[]) => void) => {
    const now = Date.now();
    onNext(
      by === 'count'
        ? [{ songId: 'own', count: 7, lastPlayedAtMs: now }]
        : [
            { songId: 'p1', count: 1, lastPlayedAtMs: now - 2 * 60 * 60 * 1000 },
            { songId: 'own', count: 7, lastPlayedAtMs: now - 3 * 24 * 60 * 60 * 1000 },
          ],
    );
    return () => undefined;
  },
}));

function renderPage(path = '/trending') {
  return render(
    <FakeAuthProvider value={fakeAuth()}>
      <MemoryRouter initialEntries={[path]}>
        <TrendingPage />
      </MemoryRouter>
    </FakeAuthProvider>,
  );
}

const rows = () =>
  within(screen.getByRole('tabpanel'))
    .getAllByRole('listitem')
    .map((li) => li.textContent);

describe('TrendingPage', () => {
  it("opens on everyone's plays and never lists a private song", async () => {
    renderPage();
    expect(await screen.findByRole('tab', { name: 'Everyone' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const list = rows();
    expect(list).toHaveLength(2);
    expect(list[0]).toMatch(/^1Friend hit.*Shared by Rahul.*4 plays/);
    expect(list[1]).toMatch(/^2Shared by me.*Shared by you.*1 play$/);
  });

  it('keeps the user’s own top songs in a tab', () => {
    renderPage();
    fireEvent.click(screen.getByRole('tab', { name: 'My top songs' }));
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toMatch(/^1My private song.*7 plays/);
  });

  it('lists recently played songs with when they were played', () => {
    renderPage('/trending?tab=recent');
    expect(rows()[0]).toMatch(/Friend hit.*2 hr ago/);
    expect(rows()[1]).toMatch(/My private song.*3 days ago/);
  });
});
