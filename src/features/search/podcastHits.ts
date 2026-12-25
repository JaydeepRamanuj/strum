import { normalizeText } from '@/lib/keywords';
import type { Podcast } from '@/types/podcast';
import { matchScore, parseQuery } from './searchEngine';

/** Podcasts whose title, owner or episode titles have every word of the query; title matches first. */
export function podcastHits(podcasts: Podcast[], query: string): Podcast[] {
  const words = parseQuery(query);
  return podcasts
    .flatMap((podcast) => {
      const texts = [podcast.title, podcast.owner?.name, ...podcast.episodes.map((e) => e.title)];
      if (matchScore(normalizeText(texts.filter(Boolean).join(' ')), words) === 0) return [];
      return [{ podcast, score: matchScore(normalizeText(podcast.title), words) }];
    })
    .sort((a, b) => b.score - a.score || a.podcast.title.localeCompare(b.podcast.title))
    .map((hit) => hit.podcast);
}
