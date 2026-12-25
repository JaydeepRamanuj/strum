import clsx from 'clsx';
import { Music, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { gradientFor } from '@/lib/gradient';

interface CoverProps {
  src?: string | null;
  /** Picks a stable gradient for a song without a cover. A plain tile without it. */
  seed?: string;
  alt?: string;
  className?: string;
  rounded?: 'none' | 'sm' | 'md';
  /** Shown when there is no picture. */
  icon?: LucideIcon;
}

const radius = { none: '', sm: 'rounded-[5px]', md: 'rounded-xl' };

export function Cover({
  src,
  seed,
  alt = '',
  className,
  rounded = 'sm',
  icon: Icon = Music,
}: CoverProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = !!src && failedSrc !== src;

  return (
    <div
      className={clsx(
        'relative aspect-square shrink-0 overflow-hidden',
        radius[rounded],
        !showImage && !seed && 'border border-border bg-surface',
        className,
      )}
      style={showImage || !seed ? undefined : { backgroundImage: gradientFor(seed) }}
    >
      {showImage ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <Icon
          className={clsx(
            'absolute inset-0 m-auto size-2/5 max-h-10 max-w-10',
            seed ? 'text-white/70' : 'text-muted',
          )}
          aria-hidden
        />
      )}
    </div>
  );
}
