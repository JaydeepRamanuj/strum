import { Play } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Spinner } from '@/components/Spinner';

interface StatsTabProps {
  /** What the list covers, e.g. "Most played in the last 7 days". */
  caption: string;
  icon: ReactNode;
  loading: boolean;
  error: Error | null;
  empty: boolean;
  emptyTitle: string;
  emptyDescription: string;
  onPlayAll: () => void;
  children: ReactNode;
}

/** Shared frame of the Trending tabs: caption and Play all, or the loading, error or empty state. */
export function StatsTab({
  caption,
  icon,
  loading,
  error,
  empty,
  emptyTitle,
  emptyDescription,
  onPlayAll,
  children,
}: StatsTabProps) {
  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner label="Loading songs" />
      </div>
    );
  }
  if (error) {
    return (
      <EmptyState
        icon={icon}
        title="Couldn't load this list"
        description="Check your connection and try again."
      />
    );
  }
  if (empty) return <EmptyState icon={icon} title={emptyTitle} description={emptyDescription} />;
  return (
    <div className="px-4 pb-4 md:px-8">
      <div className="flex items-center justify-between gap-3 pb-2">
        <p className="text-sm text-muted">{caption}</p>
        <Button variant="secondary" className="shrink-0" onClick={onPlayAll}>
          <Play className="size-4" aria-hidden />
          Play all
        </Button>
      </div>
      {children}
    </div>
  );
}
