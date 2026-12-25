import { create } from 'zustand';
import { Mp3Index } from './mp3Frames';
import { encodeWave } from './waveform';

const STORAGE_KEY = 'strum.waves';
/** About 200 bytes each. The oldest go first. */
const MAX_WAVES = 400;

interface WaveformState {
  /** Song id → waveform (see waveform.ts), oldest first. */
  waves: Record<string, string>;
}

function load(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

/** Waveforms of the songs this device has downloaded at least once, by playing or saving them. */
export const useWaveformStore = create<WaveformState>(() => ({ waves: load() }));

export const hasWave = (songId: string): boolean => songId in useWaveformStore.getState().waves;

/** Saves a song's waveform from the loudness of its MP3 frames. */
export function saveWave(songId: string, loudness: ArrayLike<number>): void {
  if (hasWave(songId)) return;
  const wave = encodeWave(loudness);
  if (wave) storeWave(songId, wave);
}

function storeWave(songId: string, wave: string): void {
  const entries = [...Object.entries(useWaveformStore.getState().waves), [songId, wave]];
  const waves = Object.fromEntries(entries.slice(-MAX_WAVES)) as Record<string, string>;
  useWaveformStore.setState({ waves });
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(waves));
  } catch {
    // Storage full or blocked: the waveform lasts until the app is closed.
  }
}

/** The waveform of an MP3 file, or null if it isn't an MP3. */
export async function readWave(file: Blob): Promise<string | null> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const index = new Mp3Index();
  index.feed(bytes, bytes.length);
  index.finish();
  return index.bad ? null : encodeWave(index.loudness);
}

/** For songs played as a whole file (iPhone): reads the waveform from the MP3's bytes. */
export async function saveWaveFrom(songId: string, file: Blob): Promise<void> {
  if (hasWave(songId)) return;
  const wave = await readWave(file);
  if (wave) storeWave(songId, wave);
}

/** Uses waveforms that came with the data (podcast episodes). Not stored: they come again next time. */
export function showWaves(waves: Record<string, string>): void {
  useWaveformStore.setState((s) => ({ waves: { ...waves, ...s.waves } }));
}
