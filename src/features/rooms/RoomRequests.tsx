import { Check, X } from 'lucide-react';
import { Button } from '@/components/Button';
import { Cover } from '@/components/Cover';
import { IconButton } from '@/components/IconButton';
import { SectionHeading } from '@/components/SectionHeading';
import type { RoomRequest } from '@/types/room';

interface RoomRequestsProps {
  requests: RoomRequest[];
  /** Left out once the room is closing: nothing more can be added. */
  onAccept?: (request: RoomRequest) => void;
  onRemove: (request: RoomRequest) => void;
}

/** Songs waiting for the room's owner to accept or decline. */
export function RoomRequests({ requests, onAccept, onRemove }: RoomRequestsProps) {
  if (requests.length === 0) return null;
  return (
    <section aria-label="Requests">
      <SectionHeading>
        Requests
        <span className="rounded-md bg-accent px-1.5 text-2xs font-semibold text-accent-fg tabular-nums">
          {requests.length}
        </span>
      </SectionHeading>
      <ul className="border-t border-border">
        {requests.map((request) => (
          <li
            key={request.id}
            className="flex min-h-14 items-center gap-3 border-b border-border bg-tint px-4 py-2 md:px-6"
          >
            <Cover src={request.song.coverUrl} seed={request.song.id} className="size-9.5" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{request.song.title}</p>
              <p className="truncate text-xs text-muted">{request.name} asked for this</p>
            </div>
            {onAccept && (
              <Button
                size="sm"
                aria-label={`Accept ${request.song.title}`}
                onClick={() => onAccept(request)}
              >
                <Check aria-hidden />
                Accept
              </Button>
            )}
            <IconButton
              label={`Decline ${request.song.title}`}
              icon={<X className="size-4.5" />}
              onClick={() => onRemove(request)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
