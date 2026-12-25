import { DiscoverPlaylistCard } from './DiscoverPlaylistCard';
import { usePinnedPlaylists } from './usePinnedPlaylists';

/** Pinned playlists at the top of Library → Playlists on phones, which have no sidebar. */
export function PinnedLibrarySection() {
  const { pinned, togglePin } = usePinnedPlaylists();
  if (pinned.length === 0) return null;

  return (
    <section aria-labelledby="library-pinned" className="px-4 pb-4 md:hidden">
      <h2
        id="library-pinned"
        className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase"
      >
        Pinned
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {pinned.map((item) => (
          <li key={item.playlist.id}>
            <DiscoverPlaylistCard
              item={item}
              mine={false}
              pinned
              onTogglePin={() => togglePin(item.playlist)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
