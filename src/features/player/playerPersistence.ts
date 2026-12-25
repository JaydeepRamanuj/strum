import { isWideScreen } from '@/lib/mediaQuery';
import type { PlaySource } from '@/types/player';
import type { Song } from '@/types/song';

const QUEUE_KEY = 'strum.player.queue';
const VOLUME_KEY = 'strum.player.volume';
const SPEED_KEY = 'strum.player.speed';
const QUEUE_PANEL_KEY = 'strum.player.queuePanel';

export interface QueueSnapshot {
  songs: Song[];
  index: number;
  positionSec: number;
  source: PlaySource | null;
}

/** Saves the queue on this device. Storage can be blocked (private mode), so failures are ignored. */
export function saveLocalQueue(snapshot: QueueSnapshot): void {
  try {
    const plain = { ...snapshot, songs: snapshot.songs.map((s) => ({ ...s, createdAt: null })) };
    localStorage.setItem(QUEUE_KEY, JSON.stringify(plain));
  } catch {
    // Storage unavailable: resume-on-reload simply won't work on this device.
  }
}

export function loadLocalQueue(): QueueSnapshot | null {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<QueueSnapshot>;
    if (!Array.isArray(parsed.songs) || parsed.songs.length === 0) return null;
    return {
      songs: parsed.songs as Song[],
      index: typeof parsed.index === 'number' ? parsed.index : 0,
      positionSec: typeof parsed.positionSec === 'number' ? parsed.positionSec : 0,
      source: parsed.source ?? null,
    };
  } catch {
    return null;
  }
}

export function clampVolume(v: number): number {
  return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1;
}

export function loadVolume(): number {
  try {
    const raw = localStorage.getItem(VOLUME_KEY);
    return raw === null ? 1 : clampVolume(Number(raw));
  } catch {
    return 1;
  }
}

export function saveVolume(volume: number): void {
  try {
    localStorage.setItem(VOLUME_KEY, String(volume));
  } catch {
    // Not persisted; the default volume applies next time.
  }
}

/** Playback speeds for podcasts. */
export const SPEEDS = [0.8, 1, 1.2, 1.5, 1.75, 2];

export function loadSpeed(): number {
  try {
    const saved = Number(localStorage.getItem(SPEED_KEY));
    return SPEEDS.includes(saved) ? saved : 1;
  } catch {
    return 1;
  }
}

export function saveSpeed(speed: number): void {
  try {
    localStorage.setItem(SPEED_KEY, String(speed));
  } catch {
    // Not persisted; podcasts play at 1× next time.
  }
}

/**
 * Whether the queue starts open. On a wide screen it is a panel beside the page: open unless the user
 * closed it. On phones it is a sheet over the page, so it always starts closed.
 */
export function loadQueueOpen(): boolean {
  if (!window.matchMedia?.('(min-width: 75rem)').matches) return false;
  try {
    return localStorage.getItem(QUEUE_PANEL_KEY) !== 'closed';
  } catch {
    return true;
  }
}

export function saveQueueOpen(open: boolean): void {
  if (!isWideScreen()) return;
  try {
    localStorage.setItem(QUEUE_PANEL_KEY, open ? 'open' : 'closed');
  } catch {
    // Not persisted; the panel starts open next time.
  }
}
