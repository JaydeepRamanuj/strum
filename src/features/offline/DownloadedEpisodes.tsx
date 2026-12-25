import { CircleX, Podcast } from 'lucide-react';
import { Fragment } from 'react';
import { useNavigate } from 'react-router-dom';
import type { MenuItem } from '@/components/Menu';
import { SongList } from '@/features/library/SongList';
import { SongRow } from '@/features/library/SongRow';
import { usePlayerStore } from '@/features/player/playerStore';
import { playDownloadedEpisode } from '@/features/podcasts/playPodcast';
import { findPodcast, usePodcastStore } from '@/features/podcasts/podcastStore';
import { timeLabel } from '@/features/podcasts/progress';
import type { Song } from '@/types/song';
import { useDownloadsStore } from './downloadsStore';

/** Podcast episodes saved on this device, the parts of each podcast in order. */
export function DownloadedEpisodes({ podcasts }: { podcasts: Song[][] }) {
  const navigate = useNavigate();
  const state = usePodcastStore();
  const currentId = usePlayerStore((s) => s.queue[s.index]?.id);
  const isPlaying = usePlayerStore((s) => s.isPlaying);

  const more = (id: string, saved: Song[]): MenuItem[] => [
    // Not for a podcast that was deleted or made private: only the downloads are left of it.
    ...(findPodcast(id, state)
      ? [{ label: 'Open podcast', icon: <Podcast />, onSelect: () => navigate(`/podcast/${id}`) }]
      : []),
    ...(saved.length > 1
      ? [
          {
            label: `Remove all ${saved.length} parts`,
            icon: <CircleX />,
            onSelect: () => void useDownloadsStore.getState().remove(saved.map((s) => s.id)),
          },
        ]
      : []),
  ];

  return (
    <SongList plain label="Downloaded episodes">
      {podcasts.map((saved) => {
        const id = saved[0].podcast!.id;
        return (
          <Fragment key={id}>
            {saved.map((song) => (
              <SongRow
                key={song.id}
                song={song}
                selectMode={false}
                selected={false}
                isCurrent={song.id === currentId}
                isPlaying={isPlaying}
                onToggleSelected={() => undefined}
                onPlay={() => playDownloadedEpisode(song)}
                trailing={timeLabel(song, state.progress?.[id])}
                moreItems={more(id, saved)}
              />
            ))}
          </Fragment>
        );
      })}
    </SongList>
  );
}
