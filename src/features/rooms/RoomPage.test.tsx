import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useToastStore } from '@/components/toastStore';
import { usePlayerStore } from '@/features/player/playerStore';
import { FakeAuthProvider, fakeAuth } from '@/test/fakeAuth';
import type { Room, RoomRequest, RoomSession, RoomSong } from '@/types/room';
import { RoomHost } from './RoomHost';
import { RoomPage } from './RoomPage';
import { leaveRoom } from './roomSession';

/** A tiny in-memory backend: every write reaches every subscriber, like Firestore. */
const db = vi.hoisted(() => {
  const subs = { room: new Set<() => void>(), requests: new Set<() => void>() };
  const state = { room: null as unknown, requests: [] as unknown[] };
  const emit = () => [...subs.room, ...subs.requests].forEach((f) => f());
  return { subs, state, emit };
});

const api = vi.hoisted(() => ({
  saveSession: vi.fn(),
  openRoom: vi.fn(),
  acceptRequest: vi.fn(),
  addRequest: vi.fn(),
  removeRequest: vi.fn(),
}));

vi.mock('@/config/firebase', () => ({ db: {}, auth: {} }));
vi.mock('./clockApi', () => ({ writeClock: () => Promise.reject(new Error('offline')) }));
vi.mock('./roomApi', () => {
  const live = (set: Set<() => void>, read: () => unknown) => {
    return (_id: string, onNext: (v: unknown) => void) => {
      const push = () => onNext(read());
      set.add(push);
      push();
      return () => set.delete(push);
    };
  };
  return {
    ...api,
    deleteRoom: vi.fn(),
    updateRoomDetails: vi.fn(),
    markListening: () => Promise.resolve(),
    stopListening: () => Promise.resolve(),
    subscribeListeners: (_id: string, onNext: (l: unknown[]) => void) => {
      onNext([
        { uid: 'u1', name: 'Asha Test', seenAtMs: Date.now() },
        { uid: 'u3', name: 'Meera', seenAtMs: Date.now() },
        { uid: 'u4', name: 'Gone', seenAtMs: Date.now() - 10 * 60_000 },
      ]);
      return () => undefined;
    },
    subscribeRoom: live(db.subs.room, () => db.state.room),
    subscribeRequests: live(db.subs.requests, () => db.state.requests),
  };
});
vi.mock('@/features/player/audioEngine', () => ({
  MEDIA_ERR_DECODE: 3,
  audioEngine: {
    load: vi.fn(),
    play: vi.fn(),
    pause: vi.fn(),
    seek: vi.fn(),
    setVolume: vi.fn(),
    setMuted: vi.fn(),
    setNext: vi.fn(),
    hasLocal: () => false,
    subscribe: () => () => undefined,
  },
}));
const librarySong = (id: string, title: string, extra = {}) => ({
  id,
  title,
  artist: `Artist ${id}`,
  album: null,
  durationSec: 200,
  cloudinaryPublicId: id,
  format: 'mp3',
  coverPublicId: null,
  coverUrl: null,
  searchKeywords: [],
  deleted: false,
  isPublic: false,
  dupKey: null,
  ...extra,
});
vi.mock('@/features/library/songApi', () => ({
  subscribeSongs: (_u: string, _d: boolean, onNext: (s: unknown[]) => void) => {
    onNext([]);
    return () => undefined;
  },
}));
vi.mock('@/features/discover/publicSongApi', () => ({
  subscribePublicSongs: (onNext: (s: unknown[]) => void) => {
    const owner = { uid: 'u2', name: 'Rahul' };
    onNext(['a', 'x', 'y'].map((id) => librarySong(id, `Song ${id}`, { isPublic: true, owner })));
    return () => undefined;
  },
}));
vi.mock('@/features/discover/publicPlaylistApi', () => ({
  subscribePublicPlaylists: () => () => undefined,
}));
vi.mock('@/features/playlists/playlistApi', () => ({
  subscribePlaylists: (_u: string, onNext: (p: unknown[]) => void) => {
    onNext([{ id: 'p1', name: 'Road trip', coverUrl: null, songIds: ['y', 'a', 'x'] }]);
    return () => undefined;
  },
  applyPublishPlan: () => Promise.resolve(),
}));

const roomSong = (id: string): RoomSong => ({
  id,
  title: `Song ${id}`,
  artist: 'Artist',
  album: null,
  durationSec: 200,
  cloudinaryPublicId: id,
  format: 'mp3',
  coverPublicId: null,
  coverUrl: null,
  owner: { uid: 'u2', name: 'Rahul' },
  requestedBy: null,
});
const makeRoom = (over: Partial<Room> = {}): Room => ({
  id: 'u2',
  ownerUid: 'u2',
  ownerName: 'Rahul',
  name: 'Late Night Lo-fi',
  genre: 'Lo-fi',
  description: 'Slow songs',
  activeTimes: 'Fri–Sun, 10 pm–1 am',
  songs: [roomSong('a'), roomSong('b'), roomSong('c')],
  startedAtMs: Date.now() - 30_000,
  closing: false,
  createdAt: null,
  ...over,
});
const request = (id: string, songId: string, uid = 'u3', name = 'Meera'): RoomRequest => ({
  id,
  uid,
  name,
  song: roomSong(songId),
  createdAtMs: 0,
});

const setRoom = (room: Room | null, requests: RoomRequest[] = []) => {
  db.state.room = room;
  db.state.requests = requests;
  db.emit();
};
const theirs = (requests: RoomRequest[] = []) => setRoom(makeRoom(), requests);
const mine = (over: Partial<Room> = {}, requests: RoomRequest[] = []) =>
  setRoom(makeRoom({ id: 'u1', ownerUid: 'u1', ownerName: 'Asha Test', ...over }), requests);

function renderPage(id = 'u2') {
  return render(
    <FakeAuthProvider value={fakeAuth()}>
      <MemoryRouter initialEntries={[`/rooms/${id}`]}>
        <Routes>
          <Route path="/rooms/:id" element={<RoomPage />} />
        </Routes>
        <RoomHost />
      </MemoryRouter>
    </FakeAuthProvider>,
  );
}
const button = (name: string | RegExp) => screen.queryByRole('button', { name });
const messages = () => useToastStore.getState().toasts.map((t) => t.message);
const saved = () => api.saveSession.mock.lastCall?.[1] as RoomSession;

beforeEach(() => {
  leaveRoom();
  vi.clearAllMocks();
  for (const f of Object.values(api)) f.mockResolvedValue(undefined);
  api.openRoom.mockImplementation((_id: string, session: RoomSession) => {
    db.state.room = { ...(db.state.room as Room), ...session };
    return Promise.resolve();
  });
  usePlayerStore.setState({ queue: [], originalQueue: [], index: 0, isPlaying: false });
  useToastStore.setState({ toasts: [] });
});

describe('a listener', () => {
  it('sees the details, what is playing and next, and who is there', () => {
    theirs();
    renderPage();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Late Night Lo-fi');
    expect(
      screen.getByText('Live, hosted by Rahul. Lo-fi. Usually Fri–Sun, 10 pm–1 am.'),
    ).toBeInTheDocument();
    const now = within(screen.getByRole('region', { name: 'Now playing' }));
    expect(now.getByText('Song a')).toBeInTheDocument();
    const schedule = within(screen.getByRole('region', { name: 'Schedule' }));
    expect(schedule.getAllByRole('listitem').map((l) => l.textContent)).toEqual([
      expect.stringContaining('Song a'),
      expect.stringContaining('Song b'),
      expect.stringContaining('Song c'),
      expect.stringContaining('Room closes unless Rahul adds more'),
    ]);
    const here = within(screen.getByRole('region', { name: 'Listening' }));
    expect(here.getAllByRole('img').map((p) => p.getAttribute('aria-label'))).toEqual([
      'You',
      'Meera',
    ]);
  });

  it('can join and leave, but has nothing to change the music with', () => {
    theirs();
    renderPage();
    expect(button('Request a song')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Join room' }));
    expect(usePlayerStore.getState()).toMatchObject({ roomId: 'u2', isPlaying: true });
    expect(button('Request a song')).toBeInTheDocument();
    for (const name of [/Skip/, /Stop/, 'Add songs', /Reorder/, /Remove/, 'Room options']) {
      expect(button(name)).toBeNull();
    }
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(usePlayerStore.getState().roomId).toBeNull();
  });

  it('requests a song that is not already in the room, in a free slot', async () => {
    theirs([request('u1_0', 'y', 'u1', 'Asha Test')]);
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Join room' }));
    fireEvent.click(screen.getByRole('button', { name: 'Request a song' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Request a song' }));
    expect(dialog.queryByRole('checkbox', { name: /Song a/ })).toBeNull();
    expect(dialog.queryByRole('checkbox', { name: /Song y/ })).toBeNull();
    fireEvent.click(dialog.getByRole('checkbox', { name: /Song x/ }));
    fireEvent.click(dialog.getByRole('button', { name: 'Request 1 song' }));
    await waitFor(() =>
      expect(api.addRequest).toHaveBeenCalledWith(
        'u2',
        'u1_1',
        { uid: 'u1', name: 'Asha Test' },
        expect.objectContaining({ id: 'x', title: 'Song x' }),
      ),
    );
  });

  it('can have three requests waiting, and only sees and takes back their own', () => {
    theirs([
      request('u1_0', 'p', 'u1'),
      request('u1_1', 'q', 'u1'),
      request('u1_2', 'r', 'u1'),
      request('u3_0', 's'),
    ]);
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Join room' }));
    expect(button('Request a song')).toBeDisabled();
    const list = within(screen.getByRole('region', { name: 'Schedule' }));
    expect(list.getAllByText('Waiting')).toHaveLength(3);
    expect(list.queryByText('Song s')).toBeNull();
    expect(button(/Accept/)).toBeNull();
    fireEvent.click(list.getByRole('button', { name: 'Take back Song q' }));
    expect(api.removeRequest).toHaveBeenCalledWith('u2', 'u1_1');
  });

  it('is told that the room is closed once it is over', () => {
    theirs();
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Join room' }));
    act(() => setRoom(makeRoom({ songs: [roomSong('a')], closing: true })));
    expect(screen.getByRole('status')).toHaveTextContent('Closing after this song');
    expect(button('Request a song')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();

    act(() => setRoom(makeRoom({ songs: [], startedAtMs: null })));
    const dialog = screen.getByRole('dialog', { name: '“Late Night Lo-fi” is closed' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'OK' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Closed right now');
  });
});

describe("the room's owner", () => {
  it('starts the room with the songs lined up, and hears it too', async () => {
    mine({ startedAtMs: null });
    renderPage('u1');
    fireEvent.click(screen.getByRole('button', { name: 'Start room' }));
    const [id, session] = api.openRoom.mock.lastCall as [string, RoomSession];
    expect(id).toBe('u1');
    expect(session.songs.map((s) => s.id)).toEqual(['a', 'b', 'c']);
    expect(session.startedAtMs).toBeGreaterThan(0);
    expect(usePlayerStore.getState().roomId).toBe('u1');
    await waitFor(() => expect(messages()).toEqual([]));
  });

  it('keeps playing while the start is still being saved', async () => {
    let save = () => {};
    api.openRoom.mockImplementation(
      (_id: string, session: RoomSession) =>
        new Promise<void>((resolve) => {
          save = () => {
            setRoom({ ...(db.state.room as Room), ...session });
            resolve();
          };
        }),
    );
    mine({ songs: [roomSong('a')], startedAtMs: null });
    renderPage('u1');
    fireEvent.click(screen.getByRole('button', { name: 'Start room' }));
    // The database still has the room as it was before it was started.
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(usePlayerStore.getState()).toMatchObject({ roomId: 'u1', isPlaying: true });
    await act(async () => save());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(usePlayerStore.getState()).toMatchObject({ roomId: 'u1', isPlaying: true });
  });

  it('is asked for songs before starting an empty room', () => {
    mine({ songs: [], startedAtMs: null });
    renderPage('u1');
    fireEvent.click(screen.getByRole('button', { name: 'Start room' }));
    expect(screen.getByRole('dialog', { name: 'Add songs' })).toBeInTheDocument();
    expect(api.openRoom).not.toHaveBeenCalled();
  });

  it('skips, removes and stops', async () => {
    mine();
    renderPage('u1');
    fireEvent.click(screen.getByRole('button', { name: 'Skip this song' }));
    expect(saved().songs.map((s) => s.id)).toEqual(['b', 'c']);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Song b' }));
    expect(saved().songs.map((s) => s.id)).toEqual(['a', 'c']);
    fireEvent.click(screen.getByRole('button', { name: 'Stop room' }));
    expect(saved()).toMatchObject({ closing: true });
    expect(saved().songs.map((s) => s.id)).toEqual(['a']);
    await waitFor(() => expect(messages()).toContain('Your room closes when this song ends'));
  });

  it('can restart a stopped room while the last song plays, with the songs that were waiting', async () => {
    api.saveSession.mockImplementation((_id: string, session: RoomSession) => {
      setRoom({ ...(db.state.room as Room), ...session });
      return Promise.resolve();
    });
    mine();
    renderPage('u1');
    expect(button('Restart room')).toBeNull();
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Stop room' })));
    expect(screen.getByRole('status')).toHaveTextContent('Closing after this song');
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Restart room' })));
    expect(saved()).toMatchObject({ closing: false });
    expect(saved().songs.map((s) => s.id)).toEqual(['a', 'b', 'c']);
    expect(button('Restart room')).toBeNull();
    expect(button('Stop room')).toBeInTheDocument();
  });

  it('adds a whole playlist at once, without the songs that were unticked', async () => {
    mine();
    renderPage('u1');
    fireEvent.click(screen.getByRole('button', { name: 'Add songs' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Add songs' }));
    fireEvent.click(dialog.getByRole('tab', { name: 'Playlists' }));
    // "Song a" is already playing in the room.
    fireEvent.click(dialog.getByRole('button', { name: /Road trip.*2 songs/ }));
    expect(dialog.getByRole('button', { name: 'Add 2 songs' })).toBeInTheDocument();
    fireEvent.click(dialog.getByRole('checkbox', { name: /Song y/ }));

    // Going back in keeps that choice.
    fireEvent.click(dialog.getByRole('button', { name: /Back to playlists/ }));
    fireEvent.click(dialog.getByRole('button', { name: /Road trip/ }));
    expect(dialog.getByRole('checkbox', { name: /Song y/ })).not.toBeChecked();
    fireEvent.click(dialog.getByRole('button', { name: 'Add 1 song' }));
    await waitFor(() => expect(saved().songs.map((s) => s.id)).toEqual(['a', 'b', 'c', 'x']));
  });

  it('can line up songs again after a stopped room has ended', () => {
    mine({ songs: [roomSong('a')], closing: true, startedAtMs: Date.now() - 500_000 });
    renderPage('u1');
    expect(button('Add songs')).toBeInTheDocument();
    expect(button('Start room')).toBeInTheDocument();
  });

  it('accepts a request to the end of the queue, naming who asked, or declines it', async () => {
    mine({}, [request('u3_0', 'x'), request('u3_1', 'y')]);
    renderPage('u1');
    fireEvent.click(screen.getByRole('button', { name: 'Accept Song x' }));
    const [id, requestId, session] = api.acceptRequest.mock.lastCall as [
      string,
      string,
      RoomSession,
    ];
    expect([id, requestId]).toEqual(['u1', 'u3_0']);
    expect(session.songs.map((s) => s.id)).toEqual(['a', 'b', 'c', 'x']);
    expect(session.songs.at(-1)?.requestedBy).toEqual({ uid: 'u3', name: 'Meera' });
    fireEvent.click(screen.getByRole('button', { name: 'Decline Song y' }));
    expect(api.removeRequest).toHaveBeenCalledWith('u1', 'u3_1');
    await act(() => Promise.resolve());
  });

  it('hears about new requests, also when a slot is used again', () => {
    mine({}, [request('u3_0', 'x')]);
    renderPage('u1');
    fireEvent.click(screen.getByRole('button', { name: 'Listen' }));
    expect(messages()).toEqual([]);
    act(() => mine({}, [request('u3_0', 'y')]));
    expect(messages()).toEqual(['Meera requested “Song y”']);
  });
});
