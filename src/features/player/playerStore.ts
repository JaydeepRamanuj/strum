import { create } from 'zustand';
import { toast } from '@/components/toastStore';
import type { PlaySource, RepeatMode } from '@/types/player';
import type { Song } from '@/types/song';
import { audioEngine, MEDIA_ERR_DECODE, type EngineEvent, type Track } from './audioEngine';
import {
  loadQueueOpen,
  loadSpeed,
  loadVolume,
  saveQueueOpen,
  saveSpeed,
  saveVolume,
  type QueueSnapshot,
} from './playerPersistence';
import { initMediaSession, updateMediaSession } from './mediaSession';
import { moveItem, nextIndex, prevTarget, shuffleAround } from './queueLogic';
import { warmStream } from './nextTrack';
import { audioIsMp3, audioUrlOf, playsOriginal } from './songSource';
import { createPlayTracker } from '@/features/stats/playTracker';
import { isDownloaded, offlineAudioUrl } from '@/features/offline/downloadsStore';

/** The next song is handed to the engine (which downloads it) from the middle of the current one, or this long before its end. */
const PRELOAD_BEFORE_END_SEC = 60;
/** Episodes are long: the next one is only downloaded once this one is nearly over (at 1×). */
const PRELOAD_EPISODE_BEFORE_END_SEC = 180;
/** Playing but silent for this long (a hung load or stalled stream) counts as a network error. */
export const STALL_TIMEOUT_MS = 12_000;
/**
 * Waits before each retry of a song that failed to load. A song that already played is fine,
 * so its failures are network trouble (e.g. Wi-Fi dropping when the phone locks) and it gets
 * more patience (~1 min). So does a song reached because the previous one ended: the phone is
 * likely locked. A song the user picked that never started may be a broken file and gets less.
 */
export const RETRY_DELAYS_MS = [1000, 2000, 4000, 8000, 15000, 30000];
const RETRIES_IF_NEVER_STARTED = 2;
export const LIBRARY_SOURCE: PlaySource = { type: 'library', name: 'Library' };

export interface PlayerState {
  /** Current play order. `queue[index]` is the song that is loaded. */
  queue: Song[];
  /** Order before shuffle; restored when shuffle is turned off. */
  originalQueue: Song[];
  index: number;

  isPlaying: boolean;
  isBuffering: boolean;
  /** Browser blocked autoplay; the UI should show "Tap to play". */
  needsTap: boolean;
  positionSec: number;
  durationSec: number;

  volume: number;
  muted: boolean;
  /** Playback speed of podcasts. Songs always play at 1×: see `playbackRate`. */
  speed: number;
  shuffle: boolean;
  repeat: RepeatMode;
  source: PlaySource | null;
  queueOpen: boolean;
  /** The queue on Now Playing, which always opens without it. */
  nowPlayingQueueOpen: boolean;
  /**
   * Set while listening in a room (features/rooms). The room decides what plays, so skipping,
   * seeking, shuffle, repeat and queue changes do nothing. Playing anything else leaves the room.
   */
  roomId: string | null;

  playList: (songs: Song[], startIndex: number, source: PlaySource) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  seek: (sec: number) => void;

  playNext: (song: Song) => void;
  addToQueue: (song: Song) => void;
  /** Only songs after the current one can be removed or moved. */
  removeFromQueue: (index: number) => void;
  moveInQueue: (from: number, to: number) => void;
  clearQueue: () => void;
  /**
   * The podcast that is playing was edited (parts added, moved, renamed or deleted): updates the queue
   * around the current episode, which plays on.
   */
  syncEpisodes: (episodes: Song[]) => void;

  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  setSpeed: (speed: number) => void;
  setQueueOpen: (open: boolean) => void;
  setNowPlayingQueueOpen: (open: boolean) => void;

  /** Puts a saved queue back in place, paused at the saved position. */
  restore: (snapshot: QueueSnapshot) => void;

  /** Plays a room's songs (the current one first) from where the room is. */
  enterRoom: (room: { id: string; name: string }, songs: Song[], positionSec: number) => void;
  /** Changes what comes after the current song to match the room. The current song plays on. */
  setRoomUpcoming: (songs: Song[]) => void;
  /** Moves within the current song to catch up with the room. */
  seekInRoom: (sec: number) => void;
  /** Stops the room's music and puts the user's own queue back, paused (null: an empty player). */
  exitRoom: (own: QueueSnapshot | null) => void;
}

// ---- internals (module scope so engine callbacks can reach the store) -----------------

const get = () => usePlayerStore.getState();
const set = (partial: Partial<PlayerState>) => usePlayerStore.setState(partial);
const currentSong = (s: PlayerState = get()): Song | null => s.queue[s.index] ?? null;

let consecutiveFailures = 0;
/** Bumped on every load, so a slow read of a downloaded copy can't load over a newer song. */
let loadToken = 0;
/** The song the engine has. Not the current one while that can't load, or its copy is still being read. */
let engineSongId: string | null = null;

// ---- recovery after a load or network error ------------------------------------------
/** The loaded song has started playing at least once since it was chosen. */
let startedCurrent = false;
/** The current song was reached automatically, not picked: retry it for longer. */
let patient = false;
/** Retries used for the current song since it last played. */
let retryAttempt = 0;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
/** The element gave up after an error; play() must reload the song instead of resuming. */
let needsReload = false;
/** The current song is waiting for the connection to come back. */
let waitingForConnection = false;
/** The queue played to its end with repeat off; play() starts it again. */
let queueEnded = false;

// The watchdog runs while the player should be making sound but isn't.
let watchdogTimer: ReturnType<typeof setTimeout> | null = null;
let silentSince: number | null = null;

function clearWatchdog(): void {
  if (watchdogTimer !== null) clearTimeout(watchdogTimer);
  watchdogTimer = null;
  silentSince = null;
}

/** Does nothing if already running, so repeated `stalled` events can't keep putting it off. */
function armWatchdog(): void {
  // A retry or the connection is already being waited for; don't count the same stall twice.
  if (retryTimer !== null || waitingForConnection) return;
  if (watchdogTimer !== null || !get().isPlaying) return;
  silentSince = Date.now();
  watchdogTimer = setTimeout(() => {
    clearWatchdog();
    if (get().isPlaying) handleError(0);
  }, STALL_TIMEOUT_MS);
}

function cancelRecovery(): void {
  if (retryTimer !== null) clearTimeout(retryTimer);
  retryTimer = null;
  clearWatchdog();
}

/** Reloads the current song where it was, playing again if it was playing. */
function resumeCurrent(): void {
  cancelRecovery();
  const s = get();
  loadCurrent(s.positionSec, s.isPlaying, 'recover');
}

/** Offline: keep the song and position, and carry on as soon as the connection is back. */
function waitForConnection(): void {
  cancelRecovery();
  needsReload = true;
  waitingForConnection = true;
  set({ isBuffering: get().isPlaying });
}

/**
 * Called when the app is opened again or the connection returns. Timers are throttled or frozen in
 * the background, so don't wait for them if the player should be playing but is stuck.
 */
function recoverIfStuck(): void {
  if (!get().isPlaying) return;
  const stalled = silentSince !== null && Date.now() - silentSince >= STALL_TIMEOUT_MS;
  if (!needsReload && retryTimer === null && !stalled) return;
  retryAttempt = 0;
  resumeCurrent();
}

/** Podcast episodes play in order: shuffle and repeat don't apply (docs/phase-15-podcasts.md). */
const repeatOf = (s: PlayerState): RepeatMode => (currentSong(s)?.podcast ? 'off' : s.repeat);

/** How fast the current song plays: only podcasts, and never in a room, where everyone hears the same. */
const playbackRate = (s: PlayerState): number =>
  s.roomId === null && currentSong(s)?.podcast ? s.speed : 1;

let resumePoint: ((song: Song) => number) | null = null;

/** Registers the function that says where an episode was left, in seconds (null removes it). */
export function setResumePoint(fn: ((song: Song) => number) | null): void {
  resumePoint = fn;
}

/** Songs start at 0:00; episodes where they were left. */
const startOf = (song: Song | undefined): number =>
  song?.podcast ? (resumePoint?.(song) ?? 0) : 0;

/** The song can play without a connection. */
function hasLocalAudio(songId: string): boolean {
  return isDownloaded(songId) || audioEngine.hasLocal(songId);
}

/** What the engine needs to stream a song (a downloaded copy replaces the URL). */
function trackFor(song: Song): Track {
  return {
    id: song.id,
    url: audioUrlOf(song),
    mp3: audioIsMp3(song),
    ...(song.podcast && { progressive: true }),
  };
}

/** The song that plays when the current one ends, if it isn't a replay under repeat one. */
function upcomingSong(s: PlayerState = get()): Song | null {
  const repeat = repeatOf(s);
  if (repeat === 'one') return null;
  const n = nextIndex(s.index, s.queue.length, repeat);
  return n === null ? null : s.queue[n];
}

/**
 * The song the engine should join after the current one: under repeat one, the song itself. The engine
 * always starts it at 0:00 and in the same way as the current one, so an episode that was left
 * part-way, or that follows a song, is loaded on its own when its turn comes.
 */
function engineNextSong(s: PlayerState = get()): Song | null {
  const current = currentSong(s);
  if (repeatOf(s) === 'one') return current;
  const next = upcomingSong(s);
  if (next?.podcast && (!current?.podcast || startOf(next) > 0)) return null;
  return next;
}

const OFFLINE_NO_DOWNLOADS =
  "You're offline. Download songs while you're online to listen without a connection.";
/** Why nothing can play right now. */
const offlineMessage = () => {
  const song = currentSong();
  return song?.podcast
    ? `You're offline, and "${song.title}" isn't downloaded.`
    : OFFLINE_NO_DOWNLOADS;
};

/**
 * Next downloaded song in the queue after `from` (wrapping), or null. Used while offline. Podcasts are
 * heard in order: it doesn't look past an episode, or go back to one.
 */
function nextDownloadedIndex(from: number): number | null {
  const { queue } = get();
  if (queue[from]?.podcast) return null;
  for (let step = 1; step < queue.length; step++) {
    const i = (from + step) % queue.length;
    if (queue[i].podcast) return i > from && isDownloaded(queue[i].id) ? i : null;
    if (isDownloaded(queue[i].id)) return i;
  }
  return null;
}

function stopWithMessage(message: string): void {
  consecutiveFailures = 0;
  audioEngine.pause();
  set({ isPlaying: false, isBuffering: false });
  toast.error(message);
}

// Top songs: tells the app when the current song has been listened to long enough to count.
const playTracker = createPlayTracker();
let onPlayCounted: ((song: Song) => void) | null = null;

/** Registers the function called once per song play that counts (null removes it). */
export function setPlayCountedHandler(handler: ((song: Song) => void) | null): void {
  onPlayCounted = handler;
}

/**
 * How a load started, which decides what happens when there is no connection:
 * - `fresh`: the user picked a song. Offline, jump to a downloaded one or say why not.
 * - `auto`: the previous song ended. Offline, jump to a downloaded one or wait for the connection.
 * - `recover`: reloading the same song after an error. Offline, wait for the connection.
 */
type LoadMode = 'fresh' | 'auto' | 'recover';

function loadCurrent(startAt: number, autoplay: boolean, mode: LoadMode = 'fresh'): void {
  let song = currentSong();
  if (!song) return;
  cancelRecovery();
  queueEnded = false;
  if (mode !== 'recover') {
    startedCurrent = false;
    retryAttempt = 0;
    patient = mode === 'auto';
    waitingForConnection = false;
    // Reloading the same song keeps what has been listened to so far.
    playTracker.reset();
  }
  if (!navigator.onLine && !hasLocalAudio(song.id)) {
    // Offline: only downloaded songs can play, so move to the next one that is.
    const alt = mode === 'recover' ? null : nextDownloadedIndex(get().index);
    if (alt === null) {
      if (mode === 'fresh') {
        // This song isn't loaded (the last one may still be), so play() has to load it first.
        needsReload = true;
        if (autoplay) stopWithMessage(offlineMessage());
        return;
      }
      if (mode === 'auto' && song.podcast) {
        toast.info(`"${song.title}" isn't downloaded. It plays when you're back online.`);
      }
      set({ positionSec: startAt, durationSec: song.durationSec, isPlaying: autoplay });
      waitForConnection();
      return;
    }
    set({ index: alt });
    song = currentSong()!;
    startAt = startOf(song);
    startedCurrent = false;
    retryAttempt = 0;
  }
  needsReload = false;
  waitingForConnection = false;
  set({
    positionSec: startAt,
    durationSec: song.durationSec,
    isBuffering: true,
    needsTap: false,
    isPlaying: autoplay,
  });
  armWatchdog();
  const token = ++loadToken;
  const track = trackFor(song);
  const start = (t: Track) => {
    engineSongId = t.id;
    audioEngine.load(t, startAt);
    if (autoplay) {
      // Time the new source from here, not from when a downloaded copy started being read.
      clearWatchdog();
      armWatchdog();
      audioEngine.play();
    }
  };
  // Streamed, or already in the engine's memory (it uses that copy): no waiting.
  if (!isDownloaded(song.id) || audioEngine.hasLocal(song.id)) {
    start(track);
    return;
  }
  // Downloaded: play the copy on this device (falls back to streaming if it has gone missing).
  void offlineAudioUrl(song.id).then((url) => {
    if (token !== loadToken) {
      if (url) URL.revokeObjectURL(url);
      return;
    }
    start(url ? { ...track, url } : track);
  });
}

function goTo(index: number, mode: LoadMode = 'fresh'): void {
  const song = get().queue[index];
  const startAt = startOf(song);
  // Together, so that nobody sees the new song with the old one's position or length.
  set({ index, positionSec: startAt, durationSec: song?.durationSec ?? 0 });
  loadCurrent(startAt, true, mode);
}

/** Manual "next" wraps unless repeat is off; natural song ends follow the repeat setting. */
function nextFor(manual: boolean): number | null {
  const s = get();
  const own = repeatOf(s);
  const repeat: RepeatMode = manual && own !== 'off' ? 'all' : own;
  return nextIndex(s.index, s.queue.length, repeat);
}

/** Song whose downloaded copy is being read to hand to the engine as next. */
let pendingNextId: string | null = null;

/**
 * Hands the engine the song that comes next, from the middle of the current song on, so it can
 * be downloaded and joined on without a gap. With `drop`, also clears a next song that is no
 * longer right (queue, order or repeat changed, or a seek back before the middle).
 */
function syncNext(drop = false): void {
  const s = get();
  const upNext = engineNextSong(s);
  const { positionSec, durationSec } = s;
  const from = currentSong(s)?.podcast
    ? durationSec - PRELOAD_EPISODE_BEFORE_END_SEC * playbackRate(s)
    : Math.min(durationSec / 2, durationSec - PRELOAD_BEFORE_END_SEC);
  const due =
    upNext !== null && startedCurrent && s.isPlaying && durationSec > 0 && positionSec >= from;
  if (!upNext || !due) {
    if (drop) {
      pendingNextId = null;
      audioEngine.setNext(null);
    }
    return;
  }
  const isCurrent = upNext.id === currentSong(s)?.id;
  if (isCurrent || !isDownloaded(upNext.id)) {
    if (isCurrent || navigator.onLine) audioEngine.setNext(trackFor(upNext));
    return;
  }
  if (audioEngine.hasLocal(upNext.id) || pendingNextId === upNext.id) return;
  pendingNextId = upNext.id;
  void offlineAudioUrl(upNext.id).then((url) => {
    const wanted = pendingNextId === upNext.id && engineNextSong()?.id === upNext.id;
    if (pendingNextId === upNext.id) pendingNextId = null;
    if (!wanted) {
      if (url) URL.revokeObjectURL(url);
      return;
    }
    const track = trackFor(upNext);
    audioEngine.setNext(url ? { ...track, url } : track);
  });
}

/** Lets Cloudinary make the next song's transcode while the current song plays. */
function warmUpNext(): void {
  const upNext = upcomingSong();
  if (!upNext || upNext.id === currentSong()?.id) return;
  if (!navigator.onLine || isDownloaded(upNext.id) || playsOriginal(upNext)) return;
  warmStream(upNext.cloudinaryPublicId);
}

function handleEnded(): void {
  const s = get();
  const repeat = repeatOf(s);
  if (repeat === 'one') {
    cancelRecovery();
    playTracker.reset();
    audioEngine.seek(0);
    set({ positionSec: 0 });
    audioEngine.play();
    return;
  }
  const n = nextIndex(s.index, s.queue.length, repeat);
  if (n === null) {
    cancelRecovery();
    queueEnded = true;
    set({ isPlaying: false, isBuffering: false, positionSec: s.durationSec });
    return;
  }
  goTo(n, 'auto');
}

/**
 * A load or playback error. Retries the song where it was (with growing waits), waits for the
 * connection when offline, and skips only songs that never started and keep failing.
 */
function handleError(code: number): void {
  const song = currentSong();
  if (!song) return;
  cancelRecovery();
  const offline = !navigator.onLine && !hasLocalAudio(song.id);

  if (offline) {
    // Between songs with downloads available: play one of those (see failCurrent).
    if (!startedCurrent && nextDownloadedIndex(get().index) !== null) {
      failCurrent();
      return;
    }
    waitForConnection();
    return;
  }

  // A decode error is a broken file: retrying won't help.
  const maxRetries =
    code === MEDIA_ERR_DECODE
      ? 0
      : startedCurrent || patient
        ? RETRY_DELAYS_MS.length
        : RETRIES_IF_NEVER_STARTED;
  if (retryAttempt < maxRetries) {
    const delay = RETRY_DELAYS_MS[retryAttempt];
    retryAttempt++;
    needsReload = true;
    if (get().isPlaying) set({ isBuffering: true });
    // Coming back online or to the app retries at once (see recoverIfStuck).
    retryTimer = setTimeout(resumeCurrent, delay);
    return;
  }

  if (startedCurrent) {
    // The song played before, so the file is fine: stop here rather than skip it.
    needsReload = true;
    retryAttempt = 0;
    audioEngine.pause();
    set({ isPlaying: false, isBuffering: false });
    toast.error('Lost the connection. Press play to try again.');
    return;
  }
  failCurrent();
}

/** A song that can't be played is skipped; stops if every song in the queue fails in a row. */
function failCurrent(): void {
  const song = currentSong();
  if (song?.podcast) {
    // Skipping a part would break the order.
    needsReload = true;
    retryAttempt = 0;
    stopWithMessage(
      isDownloaded(song.id)
        ? `Couldn't play "${song.title}". Remove the download and try again.`
        : `Couldn't play "${song.title}". If it was uploaded just now, try again in a few minutes.`,
    );
    return;
  }
  if (!navigator.onLine) {
    // Streaming can't work: move on to a downloaded song, or stop and say why.
    consecutiveFailures++;
    const alt = nextDownloadedIndex(get().index);
    if (alt === null || consecutiveFailures >= get().queue.length) {
      stopWithMessage(
        alt === null ? offlineMessage() : "You're offline and these songs can't play.",
      );
      return;
    }
    goTo(alt);
    return;
  }
  consecutiveFailures++;
  if (song) toast.error(`Couldn't play "${song.title}". Skipping it.`);
  const n = nextIndex(get().index, get().queue.length, get().repeat);
  if (n === null || consecutiveFailures >= get().queue.length) {
    consecutiveFailures = 0;
    audioEngine.pause();
    set({ isPlaying: false, isBuffering: false });
    return;
  }
  // Still not picked by the user, so the next one gets the same patience.
  goTo(n, patient ? 'auto' : 'fresh');
}

/** The current song has made sound: it isn't broken, and the next one can be got ready. */
function markStarted(): void {
  const isNewSong = !startedCurrent;
  consecutiveFailures = 0;
  startedCurrent = true;
  retryAttempt = 0;
  needsReload = false;
  waitingForConnection = false;
  if (isNewSong) warmUpNext();
}

/**
 * The engine moved into the next song without stopping (see setNext). Only the store's idea of
 * the current song changes; nothing is loaded.
 */
function handleAdvanced(id: string, playing: boolean): void {
  const s = get();
  const repeat = repeatOf(s);
  let n = repeat === 'one' ? s.index : nextIndex(s.index, s.queue.length, repeat);
  if (n === null || s.queue[n]?.id !== id) {
    // The queue changed just now: find the song after the current one.
    const found = s.queue.findIndex((song, i) => i > s.index && song.id === id);
    n = found >= 0 ? found : null;
  }
  if (n === null) {
    // Not in the queue any more: carry on with the song that should come next.
    handleEnded();
    return;
  }
  cancelRecovery();
  engineSongId = id;
  queueEnded = false;
  startedCurrent = false;
  retryAttempt = 0;
  // Reached automatically, like a song that ended: the phone is likely locked.
  patient = true;
  needsReload = false;
  waitingForConnection = false;
  pendingNextId = null;
  playTracker.reset();
  set({
    index: n,
    positionSec: 0,
    durationSec: s.queue[n].durationSec,
    isPlaying: true,
    isBuffering: !playing,
    needsTap: false,
  });
  if (playing) markStarted();
  else armWatchdog();
}

function handleEngineEvent(e: EngineEvent): void {
  // The song before is still in the engine: where it is, or that it ended, isn't about this one.
  if (e.type !== 'advanced' && engineSongId !== currentSong()?.id) return;
  switch (e.type) {
    case 'time':
      // The position moving means sound is coming out, whatever was reported before.
      if (e.positionSec > get().positionSec + 0.05) clearWatchdog();
      set({
        positionSec: e.positionSec,
        durationSec: e.durationSec > 0 ? e.durationSec : get().durationSec,
      });
      syncNext();
      if (playTracker.tick(e.positionSec, get().durationSec)) {
        const song = currentSong();
        if (song) onPlayCounted?.(song);
      }
      break;
    case 'advanced':
      handleAdvanced(e.id, e.playing);
      break;
    case 'playing':
      markStarted();
      cancelRecovery();
      set({ isPlaying: true, isBuffering: false, needsTap: false });
      break;
    case 'paused':
      clearWatchdog();
      set({ isPlaying: false });
      break;
    case 'waiting':
      set({ isBuffering: true });
      armWatchdog();
      break;
    case 'stalled':
      // Also fires while buffered audio is still playing; a moving position disarms again.
      armWatchdog();
      break;
    case 'canplay':
      set({ isBuffering: false });
      break;
    case 'blocked':
      clearWatchdog();
      set({ isPlaying: false, isBuffering: false, needsTap: true });
      break;
    case 'ended':
      handleEnded();
      break;
    case 'error':
      handleError(e.code);
      break;
  }
}

/** True (after telling the user why) when a room is playing and the queue can't be changed. */
function queueIsLocked(): boolean {
  if (get().roomId === null) return false;
  toast.info("You're listening in a room. Leave it to change your own queue.");
  return true;
}

function seekTo(sec: number): void {
  const d = get().durationSec;
  const target = Math.min(Math.max(0, sec), d > 0 ? d : Number.POSITIVE_INFINITY);
  queueEnded = false;
  audioEngine.seek(target);
  set({ positionSec: target });
}

const REPEAT_CYCLE: Record<RepeatMode, RepeatMode> = { off: 'all', all: 'one', one: 'off' };

// ---- store ----------------------------------------------------------------------------

export const usePlayerStore = create<PlayerState>(() => ({
  queue: [],
  originalQueue: [],
  index: 0,
  isPlaying: false,
  isBuffering: false,
  needsTap: false,
  positionSec: 0,
  durationSec: 0,
  volume: loadVolume(),
  muted: false,
  speed: loadSpeed(),
  shuffle: false,
  repeat: 'off',
  source: null,
  queueOpen: loadQueueOpen(),
  nowPlayingQueueOpen: false,
  roomId: null,

  playList: (songs, startIndex, source) => {
    if (songs.length === 0) return;
    const start = Math.min(Math.max(0, startIndex), songs.length - 1);
    const shuffle = get().shuffle && !songs[start].podcast;
    const startAt = startOf(songs[start]);
    set({
      queue: shuffle ? shuffleAround(songs, songs[start].id) : [...songs],
      originalQueue: [...songs],
      index: shuffle ? 0 : start,
      positionSec: startAt,
      durationSec: songs[start].durationSec,
      source,
      roomId: null,
    });
    loadCurrent(startAt, true);
  },

  play: () => {
    const cur = currentSong();
    if (!cur) return;
    const s = get();
    // The room's queue has run out: the room closes, it doesn't start over.
    if (queueEnded && s.roomId !== null) return;
    if (queueEnded && repeatOf(s) !== 'one') {
      // Start over (a series: its last part), or carry on if songs were added since the queue ended.
      goTo(nextIndex(s.index, s.queue.length, repeatOf(s)) ?? (cur.podcast ? s.index : 0));
      return;
    }
    if (!navigator.onLine && !hasLocalAudio(cur.id)) {
      if (waitingForConnection || (needsReload && startedCurrent)) {
        // Part-way through: keep the position and carry on when the connection is back.
        set({ isPlaying: true, needsTap: false });
        waitForConnection();
        return;
      }
      // Nothing playable is loaded: jump to a downloaded song, or explain why not.
      loadCurrent(startOf(cur), true);
      return;
    }
    if (needsReload) {
      // The element gave up after an error; load the song again where it stopped.
      set({ isPlaying: true, needsTap: false });
      retryAttempt = 0;
      resumeCurrent();
      return;
    }
    set({ isPlaying: true, needsTap: false });
    armWatchdog();
    audioEngine.play();
  },

  pause: () => {
    // Paused by the user: don't start playing again when a retry or the connection comes back.
    cancelRecovery();
    audioEngine.pause();
    set(needsReload ? { isPlaying: false, isBuffering: false } : { isPlaying: false });
  },

  togglePlay: () => {
    if (get().isPlaying) get().pause();
    else get().play();
  },

  next: () => {
    if (get().roomId !== null) return;
    const n = nextFor(true);
    if (n === null && currentSong()?.podcast) return;
    if (n === null) {
      cancelRecovery();
      audioEngine.pause();
      set({ isPlaying: false });
      return;
    }
    goTo(n);
  },

  prev: () => {
    const s = get();
    if (s.roomId !== null) return;
    if (currentSong(s)?.podcast) {
      // Always the previous part: restarting this one would lose the listener's place.
      if (s.index > 0) goTo(s.index - 1);
      return;
    }
    const target = prevTarget(s.positionSec, s.index);
    if (target.action === 'restart') get().seek(0);
    else goTo(target.index);
  },

  seek: (sec) => {
    if (get().roomId === null) seekTo(sec);
  },

  playNext: (song) => {
    if (queueIsLocked()) return;
    const s = get();
    if (s.queue.length === 0) {
      get().playList([song], 0, LIBRARY_SOURCE);
      return;
    }
    const cur = s.queue[s.index];
    const queue = [...s.queue];
    queue.splice(s.index + 1, 0, song);
    const original = [...s.originalQueue];
    const oi = original.indexOf(cur);
    original.splice(oi < 0 ? original.length : oi + 1, 0, song);
    set({ queue, originalQueue: original });
  },

  addToQueue: (song) => {
    if (queueIsLocked()) return;
    const s = get();
    if (s.queue.length === 0) {
      get().playList([song], 0, LIBRARY_SOURCE);
      return;
    }
    set({ queue: [...s.queue, song], originalQueue: [...s.originalQueue, song] });
  },

  removeFromQueue: (i) => {
    if (queueIsLocked()) return;
    const s = get();
    if (i <= s.index || i >= s.queue.length) return;
    const song = s.queue[i];
    const queue = s.queue.filter((_, k) => k !== i);
    const oi = s.originalQueue.indexOf(song);
    const original = oi < 0 ? s.originalQueue : s.originalQueue.filter((_, k) => k !== oi);
    set({ queue, originalQueue: original });
  },

  moveInQueue: (from, to) => {
    if (queueIsLocked()) return;
    const s = get();
    if (from <= s.index || from >= s.queue.length) return;
    const target = Math.min(Math.max(to, s.index + 1), s.queue.length - 1);
    if (target === from) return;
    const queue = moveItem(s.queue, from, target);
    // While shuffled, the original order is kept so turning shuffle off still works.
    set({ queue, originalQueue: s.shuffle ? s.originalQueue : [...queue] });
  },

  clearQueue: () => {
    if (queueIsLocked()) return;
    const s = get();
    const cur = currentSong(s);
    if (!cur) return;
    const oi = s.originalQueue.indexOf(cur);
    set({
      queue: s.queue.slice(0, s.index + 1),
      originalQueue: oi < 0 ? [cur] : s.originalQueue.slice(0, oi + 1),
    });
  },

  syncEpisodes: (episodes) => {
    const s = get();
    const cur = currentSong(s);
    const podcastId = cur?.podcast?.id;
    if (s.roomId !== null || !podcastId || episodes[0]?.podcast?.id !== podcastId) return;
    const index = episodes.findIndex((e) => e.id === cur.id);
    // The current part was deleted: let it play out in the queue as it was.
    if (index < 0) return;
    const others = s.queue.slice(s.index + 1).filter((song) => song.podcast?.id !== podcastId);
    const queue = [...episodes, ...others];
    const look = (list: Song[]) =>
      JSON.stringify(list.map((e) => [e.id, e.title, e.artist, e.coverUrl, e.podcast]));
    if (look(queue) === look(s.queue)) return;
    set({ queue, originalQueue: [...queue], index });
  },

  toggleShuffle: () => {
    const s = get();
    // Also with songs queued after a series: its parts stay in order.
    if (s.roomId !== null || s.queue.some((song) => song.podcast)) return;
    const cur = currentSong(s);
    if (!s.shuffle) {
      set({
        shuffle: true,
        queue: cur ? shuffleAround(s.originalQueue, cur.id) : s.queue,
        index: 0,
      });
      return;
    }
    const oi = cur ? Math.max(0, s.originalQueue.indexOf(cur)) : 0;
    set({ shuffle: false, queue: [...s.originalQueue], index: oi });
  },

  cycleRepeat: () => {
    const s = get();
    if (s.roomId === null && !currentSong(s)?.podcast) set({ repeat: REPEAT_CYCLE[s.repeat] });
  },

  setVolume: (volume) => {
    const clamped = Math.min(1, Math.max(0, volume));
    audioEngine.setVolume(clamped);
    saveVolume(clamped);
    set({ volume: clamped });
  },

  toggleMute: () => {
    const muted = !get().muted;
    audioEngine.setMuted(muted);
    set({ muted });
  },

  setSpeed: (speed) => {
    saveSpeed(speed);
    set({ speed });
  },

  setQueueOpen: (open) => {
    set({ queueOpen: open });
    saveQueueOpen(open);
  },

  setNowPlayingQueueOpen: (open) => set({ nowPlayingQueueOpen: open }),

  restore: (snapshot) => {
    if (snapshot.songs.length === 0) return;
    const index = Math.min(Math.max(0, snapshot.index), snapshot.songs.length - 1);
    const songs = [...snapshot.songs];
    set({
      queue: songs,
      originalQueue: [...songs],
      index,
      source: snapshot.source,
      positionSec: snapshot.positionSec,
      durationSec: songs[index].durationSec,
      isPlaying: false,
      needsTap: false,
    });
    // Paused: the user decides when to resume.
    loadCurrent(snapshot.positionSec, false);
  },

  enterRoom: (room, songs, positionSec) => {
    if (songs.length === 0) return;
    set({
      queue: [...songs],
      originalQueue: [...songs],
      index: 0,
      shuffle: false,
      repeat: 'off',
      source: { type: 'room', id: room.id, name: room.name },
      roomId: room.id,
    });
    // The next song isn't the user's pick, so a slow connection gets the same patience as a queue.
    loadCurrent(positionSec, true, 'auto');
  },

  setRoomUpcoming: (songs) => {
    const s = get();
    const cur = currentSong(s);
    if (s.roomId === null || !cur) return;
    const queue = [cur, ...songs];
    set({ queue, originalQueue: [...queue], index: 0 });
  },

  seekInRoom: (sec) => {
    if (get().roomId !== null) seekTo(sec);
  },

  exitRoom: (own) => {
    if (get().roomId === null) return;
    cancelRecovery();
    loadToken++;
    queueEnded = false;
    audioEngine.pause();
    set({ roomId: null, isPlaying: false, isBuffering: false, needsTap: false });
    if (own && own.songs.length > 0) {
      get().restore(own);
      return;
    }
    set({ queue: [], originalQueue: [], index: 0, source: null, positionSec: 0, durationSec: 0 });
  },
}));

// ---- wiring ---------------------------------------------------------------------------

audioEngine.subscribe(handleEngineEvent);
audioEngine.setVolume(usePlayerStore.getState().volume);

window.addEventListener('online', recoverIfStuck);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') recoverIfStuck();
});

// The speed follows the current song. Before any load: the engine applies it to the new source.
usePlayerStore.subscribe((s, prev) => {
  if (playbackRate(s) !== playbackRate(prev)) audioEngine.setRate(playbackRate(s));
});

// The engine's next song follows the queue, order and repeat setting.
usePlayerStore.subscribe((s, prev) => {
  if (s.queue === prev.queue && s.index === prev.index && s.repeat === prev.repeat) return;
  syncNext(true);
});

initMediaSession({
  play: () => get().play(),
  pause: () => get().pause(),
  next: () => get().next(),
  prev: () => get().prev(),
  seekTo: (sec) => get().seek(sec),
  seekBy: (delta) => get().seek(get().positionSec + delta),
});

let lastMediaKey = '';
usePlayerStore.subscribe((s) => {
  const song = s.queue[s.index] ?? null;
  const key = `${song?.id ?? ''}|${s.isPlaying}|${Math.floor(s.positionSec)}|${s.durationSec}|${playbackRate(s)}`;
  if (key === lastMediaKey) return;
  lastMediaKey = key;
  updateMediaSession(song, s.isPlaying, s.positionSec, s.durationSec, playbackRate(s));
});
