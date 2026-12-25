import type { Podcast } from '@/types/podcast';
import type { Song } from '@/types/song';

/**
 * A podcast's episodes as the player's queue holds them. `isPublic` stays false, so plays never count
 * towards Trending.
 */
export function episodeSongs(podcast: Podcast): Song[] {
  const series = podcast.kind === 'series';
  const parts = podcast.episodes.length;
  return podcast.episodes.map((e, i) => ({
    id: e.id,
    title: e.title,
    artist: series ? podcast.title : (podcast.owner?.name ?? 'You'),
    album: series ? `Part ${i + 1} of ${parts}` : null,
    durationSec: e.durationSec,
    cloudinaryPublicId: e.cloudinaryPublicId,
    audioUrl: e.audioUrl,
    format: e.format,
    bytes: e.bytes,
    coverPublicId: podcast.coverPublicId,
    coverUrl: podcast.coverUrl,
    searchKeywords: [],
    deleted: false,
    isPublic: false,
    dupKey: null,
    ...(podcast.owner && { owner: podcast.owner }),
    podcast: { id: podcast.id, title: podcast.title, kind: podcast.kind, part: i + 1, parts },
    createdAt: podcast.createdAt,
  }));
}

/** The line under an episode's title in the player: "AI, Explained, part 3" or "By Rahul". */
export function episodeLine(song: Song): string {
  if (song.podcast?.kind === 'series') return `${song.podcast.title}, part ${song.podcast.part}`;
  return `By ${song.owner?.name ?? 'you'}`;
}
