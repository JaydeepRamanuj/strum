import clsx from 'clsx';

const DELAYS = ['0ms', '-500ms', '-250ms'];

/** Small animated equaliser over the cover of the song that's loaded. */
export function PlayingBars({ playing }: { playing: boolean }) {
  return (
    <span
      role="img"
      aria-label={playing ? 'Playing' : 'Paused'}
      className="absolute inset-0 flex items-end justify-center gap-[2.5px] rounded-[5px] bg-black/55 pb-3 text-white"
    >
      {DELAYS.map((delay) => (
        <span
          key={delay}
          className={clsx(
            'h-3.5 w-[3px] origin-bottom scale-y-40 rounded-[1px] bg-current',
            playing && 'animate-eq',
          )}
          style={{ animationDelay: delay }}
        />
      ))}
    </span>
  );
}
