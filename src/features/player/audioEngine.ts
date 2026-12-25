/**
 * The only place that touches an <audio> element for playback. Lives outside React.
 * The player store tells it what to do (load/play/seek…) and listens to what it reports.
 *
 * Two ways to play, chosen per load:
 * - continuous stream (mseStream.ts): MP3 songs are joined into one stream, so the element never
 *   stops between songs. Used where Media Source Extensions can play MP3 (Android, desktop).
 * - one file per song: the element's `src` changes at each song; the next song is preloaded into
 *   memory so the switch needs no network. Used elsewhere (iPhone), for non-MP3 originals and for
 *   podcast episodes, which are long and often resumed part-way: the browser fetches only what it needs.
 * Either way, moving into the next song without a reload is reported as `advanced`.
 */

import { MseStream, mseSupported, NEXT_RETRY_MS, type StreamEvent } from './mseStream';
import { revokeIfBlob, type Track } from './trackData';
import { hasWave, saveWaveFrom } from './waveformStore';

export type { Track } from './trackData';

export type EngineEvent =
  | { type: 'time'; positionSec: number; durationSec: number }
  /** `code` is the MediaError code (see MEDIA_ERR_*), or 0 when the browser gave none. */
  | { type: 'error'; code: number }
  /** Playback moved into the next song (set with setNext) without a reload. */
  | { type: 'advanced'; id: string; playing: boolean }
  | {
      type: 'playing' | 'paused' | 'waiting' | 'stalled' | 'canplay' | 'ended' | 'blocked';
    };

/** MediaError code for a broken file (the MediaError global is missing in jsdom). */
export const MEDIA_ERR_DECODE = 3;

type Listener = (event: EngineEvent) => void;

/** timeupdate fires ~4 times a second; we forward at most this often. */
const TIME_EVENT_INTERVAL_MS = 250;
/** readyState from which the element has data to play on. */
const HAVE_FUTURE_DATA = 3;

/** One-file mode: the next song, downloaded into memory ahead of time. */
interface FileNext {
  track: Track;
  /** Object URL once the whole song is in memory (owned by the engine). */
  url: string | null;
  failedAt: number | null;
  controller: AbortController;
}

class AudioEngine {
  private audio: HTMLAudioElement | null = null;
  private listeners = new Set<Listener>();
  private pendingStart = 0;
  /**
   * True from load() until the new source's metadata arrives. Loading resets the element to
   * 0:00 before the start position is applied; that reset must not reach the store, or a
   * retry after a second error would start the song over.
   */
  private loadingSource = false;
  private lastTimeEmit = 0;
  /** The continuous stream, or null in one-file mode. */
  private stream: MseStream | null = null;
  /** One-file mode: the song loaded, and the object URL it plays from if the engine owns one. */
  private fileTrack: Track | null = null;
  private fileUrl: string | null = null;
  private fileNext: FileNext | null = null;
  /** The engine paused the element itself at the end of the stream: not a pause to report. */
  private quietPause = false;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /**
   * Starts loading `track` at `startAt`; playback begins only when play() is called. A copy of
   * the song already in memory is used instead of the URL. The engine owns `blob:` URLs it is given.
   */
  load(track: Track, startAt = 0): void {
    const el = this.el();
    this.pendingStart = startAt;
    this.loadingSource = true;
    this.quietPause = false;
    const useStream = track.mp3 && !track.progressive && mseSupported();

    const data = useStream ? (this.stream?.completeData(track.id) ?? null) : null;
    let localUrl: string | null = null;
    if (!data) {
      if (this.fileTrack?.id === track.id && this.fileUrl) {
        localUrl = this.fileUrl;
        this.fileUrl = null;
      } else if (this.fileNext?.track.id === track.id && this.fileNext.url) {
        localUrl = this.fileNext.url;
        this.fileNext.url = null;
      }
    }
    if (data || localUrl) revokeIfBlob(track.url);
    const source: Track = localUrl ? { ...track, url: localUrl } : track;

    this.stream?.destroy();
    this.stream = null;
    this.dropFileNext();
    this.setFileUrl(null);
    this.fileTrack = null;

    if (useStream) {
      this.stream = new MseStream(el, data ?? source, startAt, (e) => this.onStream(e));
      return;
    }
    this.fileTrack = source;
    const local = source.url.startsWith('blob:');
    this.setFileUrl(local ? source.url : null);
    // Only from a copy on this device: a streamed song isn't downloaded a second time for its waveform.
    if (local && source.mp3 && !hasWave(source.id)) {
      void fetch(source.url)
        .then((res) => res.blob())
        .then((blob) => saveWaveFrom(source.id, blob))
        .catch(() => undefined);
    }
    el.src = source.url;
    el.load();
  }

  /** The song to play after the current one (null for none). Downloaded ahead of time. */
  setNext(track: Track | null): void {
    if (this.stream) {
      if (!this.stream.setNext(track) && track) revokeIfBlob(track.url);
      return;
    }
    if (!track) {
      this.dropFileNext();
      return;
    }
    // Repeat one in one-file mode: the store replays the song when it ends.
    if (track.id === this.fileTrack?.id) {
      revokeIfBlob(track.url);
      return;
    }
    const current = this.fileNext;
    if (current?.track.id === track.id) {
      const retry = current.failedAt !== null && Date.now() - current.failedAt >= NEXT_RETRY_MS;
      if (!retry) {
        if (track.url !== current.track.url) revokeIfBlob(track.url);
        return;
      }
    }
    this.dropFileNext();
    const entry: FileNext = { track, url: null, failedAt: null, controller: new AbortController() };
    this.fileNext = entry;
    if (track.url.startsWith('blob:')) {
      entry.url = track.url;
      return;
    }
    void fetch(track.url, { mode: 'cors', signal: entry.controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Preload failed (${res.status})`);
        return res.blob();
      })
      .then((blob) => {
        if (track.mp3) void saveWaveFrom(track.id, blob).catch(() => undefined);
        const url = URL.createObjectURL(blob);
        if (this.fileNext === entry) entry.url = url;
        else URL.revokeObjectURL(url);
      })
      .catch(() => {
        if (this.fileNext === entry) entry.failedAt = Date.now();
      });
  }

  /** The song is in memory (playing or next), so it can be loaded without a connection. */
  hasLocal(songId: string): boolean {
    if (this.stream?.completeData(songId)) return true;
    if (this.fileTrack?.id === songId && this.fileUrl) return true;
    return this.fileNext?.track.id === songId && this.fileNext.url !== null;
  }

  play(): void {
    this.quietPause = false;
    const p = this.el().play();
    // Autoplay policy: the browser needs a user gesture first. Tell the UI to show "Tap to play".
    p?.catch((err: unknown) => {
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        this.emit({ type: 'blocked' });
      }
      // Other failures (e.g. AbortError when load() replaces the source) are expected or
      // reported through the error event.
    });
  }

  pause(): void {
    this.audio?.pause();
  }

  /** Moves to `sec` within the current song. */
  seek(sec: number): void {
    if (this.stream) {
      this.stream.seek(sec);
      return;
    }
    if (this.audio) this.audio.currentTime = Math.max(0, sec);
  }

  setVolume(volume: number): void {
    this.el().volume = Math.min(1, Math.max(0, volume));
  }

  setMuted(muted: boolean): void {
    this.el().muted = muted;
  }

  /** Playback speed. Also the default, which the element goes back to whenever it loads a source. */
  setRate(rate: number): void {
    const el = this.el();
    el.defaultPlaybackRate = rate;
    el.playbackRate = rate;
  }

  private emit(event: EngineEvent): void {
    for (const listener of this.listeners) listener(event);
  }

  private setFileUrl(url: string | null): void {
    if (this.fileUrl && this.fileUrl !== url) URL.revokeObjectURL(this.fileUrl);
    this.fileUrl = url;
  }

  private dropFileNext(): void {
    const next = this.fileNext;
    if (!next) return;
    this.fileNext = null;
    next.controller.abort();
    if (next.url) URL.revokeObjectURL(next.url);
  }

  private onStream(event: StreamEvent): void {
    const el = this.el();
    if (event.type === 'advanced') {
      this.emit({
        type: 'advanced',
        id: event.id,
        playing: !el.paused && el.readyState >= HAVE_FUTURE_DATA,
      });
    } else if (event.type === 'ended') {
      // The stream has no natural end: stop here, as a finished file would.
      if (!el.paused) {
        this.quietPause = true;
        el.pause();
      }
      this.emit({ type: 'ended' });
    } else {
      this.emit(event);
    }
  }

  /** One-file mode: a song finished. Plays the preloaded next song, or reports the end. */
  private onFileEnded(): void {
    const next = this.fileNext;
    if (!next?.url) {
      this.emit({ type: 'ended' });
      return;
    }
    this.fileNext = null;
    const track: Track = { ...next.track, url: next.url };
    this.setFileUrl(track.url);
    this.fileTrack = track;
    this.pendingStart = 0;
    this.loadingSource = true;
    const el = this.el();
    el.src = track.url;
    el.load();
    this.play();
    this.emit({ type: 'advanced', id: track.id, playing: false });
  }

  private el(): HTMLAudioElement {
    if (!this.audio) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.crossOrigin = 'anonymous';
      this.bind(audio);
      this.audio = audio;
    }
    return this.audio;
  }

  private bind(audio: HTMLAudioElement): void {
    audio.addEventListener('timeupdate', () => {
      if (this.loadingSource) return;
      this.stream?.check(false);
      const now = performance.now();
      if (now - this.lastTimeEmit < TIME_EVENT_INTERVAL_MS) return;
      this.lastTimeEmit = now;
      if (this.stream) {
        this.emit({
          type: 'time',
          positionSec: this.stream.position(),
          durationSec: this.stream.duration(),
        });
        return;
      }
      this.emit({
        type: 'time',
        positionSec: audio.currentTime,
        durationSec: Number.isFinite(audio.duration) ? audio.duration : 0,
      });
    });

    audio.addEventListener('loadedmetadata', () => {
      this.loadingSource = false;
      if (this.pendingStart > 0) {
        audio.currentTime = this.pendingStart;
        this.pendingStart = 0;
      }
    });

    audio.addEventListener('playing', () => this.emit({ type: 'playing' }));
    audio.addEventListener('waiting', () => {
      if (this.stream && !this.loadingSource) this.stream.check(true);
      // The stream may have just ended and paused the element: that isn't buffering.
      if (!audio.paused) this.emit({ type: 'waiting' });
    });
    audio.addEventListener('stalled', () => this.emit({ type: 'stalled' }));
    audio.addEventListener('canplay', () => this.emit({ type: 'canplay' }));
    audio.addEventListener('pause', () => {
      const quiet = this.quietPause;
      this.quietPause = false;
      // Reaching the end also fires pause; the "ended" event covers that case. A pause caused by
      // swapping the source can arrive after play() was already called again: ignore that too.
      if (!quiet && !audio.ended && audio.paused) this.emit({ type: 'paused' });
    });
    audio.addEventListener('ended', () => {
      if (!this.stream) this.onFileEnded();
    });

    audio.addEventListener('error', () => {
      // The store decides whether to retry, wait for the connection, or skip the song.
      // (Retrying here with a bare load() would pause and rewind the song without saying so.)
      if (!audio.src) return;
      this.emit({ type: 'error', code: audio.error?.code ?? 0 });
    });
  }
}

export const audioEngine = new AudioEngine();
