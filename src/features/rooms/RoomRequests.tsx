import { Check, X } from 'lucide-react';
import { Cover } from '@/components/Cover';
import { IconButton } from '@/components/IconButton';
import type { RoomRequest } from '@/types/room';

interface RoomRequestsProps {
  title: string;
  requests: RoomRequest[];
  /** Left out for a listener, who can only take their own requests back. */
  onAccept?: (request: RoomRequest) => void;
  onRemove: (request: RoomRequest) => void;
}

/** Songs waiting for the room's owner to accept or decline. */
export function RoomRequests({ title, requests, onAccept, onRemove }: RoomRequestsProps) {
  if (requests.length === 0) return null;
  return (
    <section aria-label={title}>
      <h2 className="mb-2 text-xs font-semibold tracking-wider text-muted uppercase">{title}</h2>
      <ul className="space-y-0.5">
        {requests.map((request) => (
          <li key={request.id} className="flex items-center gap-3 rounded-lg px-2 py-1.5">
            <Cover
              src={request.song.coverUrl}
              seed={request.song.id}
              className="size-10"
              rounded="md"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{request.song.title}</p>
              <p className="truncate text-xs text-muted">
                {onAccept ? `${request.name} · ${request.song.artist}` : 'Waiting for an answer'}
              </p>
            </div>
            {onAccept && (
              <IconButton
                label={`Accept ${request.song.title}`}
                icon={<Check className="size-5 text-accent" />}
                onClick={() => onAccept(request)}
              />
            )}
            <IconButton
              label={`${onAccept ? 'Decline' : 'Take back'} ${request.song.title}`}
              icon={<X className="size-5" />}
              onClick={() => onRemove(request)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
