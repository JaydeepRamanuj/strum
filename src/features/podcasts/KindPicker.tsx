import clsx from 'clsx';
import { List, Mic } from 'lucide-react';
import type { PodcastKind } from '@/types/podcast';
import { isBusy, usePodcastUpload } from './podcastUpload';

const KINDS: { id: PodcastKind; label: string; description: string; icon: typeof List }[] = [
  {
    id: 'series',
    label: 'Series',
    description: 'Parts that build on each other. Strum plays them in order.',
    icon: List,
  },
  {
    id: 'single',
    label: 'Single episode',
    description: 'One recording that stands on its own.',
    icon: Mic,
  },
];

/** A series or a single episode. */
export function KindPicker() {
  const kind = usePodcastUpload((s) => s.kind);
  const busy = usePodcastUpload(isBusy);
  const { setDetails } = usePodcastUpload.getState();
  return (
    <fieldset className="grid gap-2.5 @min-[41rem]/main:grid-cols-2" disabled={busy}>
      <legend className="sr-only">Kind of podcast</legend>
      {KINDS.map((k) => (
        <label
          key={k.id}
          className={clsx(
            'group flex cursor-pointer items-center gap-3.5 rounded-[11px] border p-3.5 outline-offset-2 has-focus-visible:outline-2 has-focus-visible:outline-accent',
            kind === k.id ? 'border-accent bg-tint' : 'border-border hover:bg-hover',
          )}
        >
          <k.icon
            className={clsx('size-5 shrink-0', kind === k.id ? 'text-accent' : 'text-muted')}
            aria-hidden
          />
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{k.label}</span>
            <span className="block text-xs text-muted">{k.description}</span>
          </span>
          <input
            type="radio"
            name="podcast-kind"
            checked={kind === k.id}
            onChange={() => setDetails({ kind: k.id })}
            className="sr-only"
          />
          <span
            aria-hidden
            className={clsx(
              'size-4.5 shrink-0 rounded-full',
              kind === k.id ? 'border-[5.5px] border-accent' : 'border-[1.5px] border-muted',
            )}
          />
        </label>
      ))}
    </fieldset>
  );
}
