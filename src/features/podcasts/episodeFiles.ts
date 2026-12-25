import { titleFromFileName } from '@/features/upload/extractMetadata';

/**
 * A title from a file name: "01-one-server.mp3" → "One server", "Part 3 - Agents.mp3" → "Agents". A
 * leading number is only dropped when it is clearly the part's number.
 */
export function episodeTitle(fileName: string): string {
  const name = titleFromFileName(fileName).replace(/_/g, ' ').trim();
  const rest = name
    .replace(/^(?:part|episode|ep)\.?\s*\d+\s*[-–:.)]*\s*/i, '')
    .replace(/^\d{1,3}\s*[-–:.)]+\s*/, '')
    .trim();
  const title = (rest || name).replace(/(\S)-(?=\S)/g, rest.includes(' ') ? '$1-' : '$1 ');
  return title.charAt(0).toUpperCase() + title.slice(1);
}

/** Files by name, with numbers compared as numbers (2 before 10). */
export const inListeningOrder = (files: File[]): File[] =>
  [...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

/** Moves the item at `from` to `to` in a new list. */
export function moveIndex<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
