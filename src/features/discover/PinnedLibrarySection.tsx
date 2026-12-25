import { cardGridClass } from '@/components/cardGrid';
import { SectionHeading } from '@/components/SectionHeading';
import { DiscoverPlaylistCard } from './DiscoverPlaylistCard';
import { usePinnedPlaylists } from './usePinnedPlaylists';

/** Pinned playlists at the top of Library → Playlists on phones, which have no sidebar. */
export function PinnedLibrarySection() {
  const { pinned, togglePin } = usePinnedPlaylists();
  if (pinned.length === 0) return null;

  return (
    <div className="md:hidden">
      <section aria-labelledby="library-pinned">
        <SectionHeading id="library-pinned">Pinned</SectionHeading>
        <ul className={cardGridClass}>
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
      <SectionHeading>Yours</SectionHeading>
    </div>
  );
}
