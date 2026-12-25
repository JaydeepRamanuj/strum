import type { ReactNode } from 'react';

interface MenuHeaderProps {
  image: ReactNode;
  title: string;
  subtitle?: string | null;
}

/** Says what a menu is about. */
export function MenuHeader({ image, title, subtitle }: MenuHeaderProps) {
  return (
    <div className="flex items-center gap-3">
      {image}
      <div className="min-w-0">
        <p className="truncate font-medium">{title}</p>
        {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
      </div>
    </div>
  );
}
