import type { ReactNode } from 'react';

interface CollectionHeaderProps {
  image: ReactNode;
  /** What it is, e.g. "Public playlist". */
  kind: string;
  title: string;
  meta: ReactNode;
  children?: ReactNode;
  actions: ReactNode;
}

/** Top of a playlist or artist page: artwork, name and what you can do with it. */
export function CollectionHeader({
  image,
  kind,
  title,
  meta,
  children,
  actions,
}: CollectionHeaderProps) {
  return (
    <header className="flex flex-col gap-4.5 px-4 pt-2 pb-4.5 md:flex-row md:items-end md:gap-6 md:px-6 md:pt-3 md:pb-5.5">
      {image}
      <div className="min-w-0 flex-1 text-muted">
        <p className="text-xs">{kind}</p>
        <h1 className="mt-0.5 mb-1.5 line-clamp-3 text-[2rem] leading-tight break-words text-fg md:text-[2.375rem]">
          {title}
        </h1>
        <p>{meta}</p>
        {children}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-fg">{actions}</div>
      </div>
    </header>
  );
}
