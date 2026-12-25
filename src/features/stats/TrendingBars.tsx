import { usePlayerStore } from '@/features/player/playerStore';
import { useTrending } from './useTrending';

const COUNT = 6;

/** The songs everyone plays most this week as a small bar chart, for Home. Tap one to play it. */
export function TrendingBars() {
  const { trending, loading } = useTrending();
  const top = trending.slice(0, COUNT);
  if (loading) return null;
  if (top.length === 0) {
    return (
      <p className="px-4 text-muted md:px-6">Nothing yet. Songs show up once friends play them.</p>
    );
  }
  const songs = top.map((t) => t.song);

  return (
    <ul className="px-4 md:px-6">
      {top.map(({ song, count }, i) => (
        <li key={song.id}>
          <button
            type="button"
            aria-label={`Play ${song.title}, ${count} ${count === 1 ? 'play' : 'plays'} this week`}
            onClick={() =>
              usePlayerStore.getState().playList(songs, i, { type: 'trending', name: 'Trending' })
            }
            className="group grid h-8 w-full grid-cols-[minmax(0,8.5rem)_1fr_1.5rem] items-center gap-3 rounded text-left"
          >
            <span className="truncate">{song.title}</span>
            <span
              className="h-2.5 min-w-1 rounded-[3px] bg-accent-soft group-hover:bg-accent"
              style={{ width: `${(count / top[0].count) * 100}%` }}
            />
            <span className="text-right text-xs text-muted tabular-nums">{count}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
