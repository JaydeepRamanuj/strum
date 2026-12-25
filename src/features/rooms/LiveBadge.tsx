/** "Live" while the room is playing. */
export function LiveBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-fg">
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      Live
    </span>
  );
}
