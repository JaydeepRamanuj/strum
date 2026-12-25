import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useState } from 'react';
import { toast } from '@/components/toastStore';
import { usePlayerStore } from '@/features/player/playerStore';
import type { Episode, Podcast, PodcastProgress } from '@/types/podcast';
import { moveIndex } from './episodeFiles';
import { EpisodeRow } from './EpisodeRow';
import { loadedEpisodeId } from './playPodcast';
import { isFinished, nextEpisode } from './progress';
import { useUpdatePodcast } from './usePodcastActions';

interface SeriesPartsProps {
  podcast: Podcast;
  progress: PodcastProgress | undefined;
  reordering: boolean;
  /** Owner only. */
  onEdit?: (episode: Episode) => void;
  onDelete?: (episode: Episode) => void;
}

/** The parts of a series in order. The owner can drag them while `reordering`. */
export function SeriesParts({ podcast, progress, reordering, onEdit, onDelete }: SeriesPartsProps) {
  const update = useUpdatePodcast();
  const loaded = usePlayerStore(loadedEpisodeId);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  // A drag that is still being saved: shown until the series itself changes.
  const [pending, setPending] = useState<{ base: Episode[]; order: Episode[] } | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const episodes = pending?.base === podcast.episodes ? pending.order : podcast.episodes;
  const shown = { ...podcast, episodes };
  const next = isFinished(shown, progress) ? null : nextEpisode(shown, progress);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const at = (id: unknown) => episodes.findIndex((e) => e.id === id);
    const order = moveIndex(episodes, at(active.id), at(over.id));
    setPending({ base: podcast.episodes, order });
    update(podcast, { episodes: order }).catch(() => {
      setPending(null);
      toast.error("Couldn't save the new order. Check your connection.");
    });
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={episodes.map((e) => e.id)} strategy={verticalListSortingStrategy}>
        <ol>
          {episodes.map((episode, i) => (
            <EpisodeRow
              key={episode.id}
              podcast={shown}
              episode={episode}
              part={i + 1}
              progress={progress}
              isCurrent={loaded === episode.id}
              isPlaying={isPlaying}
              isNext={next?.id === episode.id}
              reordering={reordering}
              onEdit={onEdit && (() => onEdit(episode))}
              onDelete={onDelete && episodes.length > 1 ? () => onDelete(episode) : undefined}
            />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}
