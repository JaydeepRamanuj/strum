import type { RoomSession } from '@/types/room';

/**
 * When each song of a session starts, and at the end when the last one is over (server time, ms).
 * For a room that isn't started, as if it started now. `session` begins with the current song (see
 * `currentSession`).
 */
export function startTimes(session: RoomSession, nowMs: number): number[] {
  const times = [session.startedAtMs ?? nowMs];
  // A song without a known length counts as one second, as in roomTimeline.
  for (const song of session.songs)
    times.push(times.at(-1)! + Math.max(1, song.durationSec) * 1000);
  return times;
}

/** "10:42 pm", in the device's own format. */
export function formatClock(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
