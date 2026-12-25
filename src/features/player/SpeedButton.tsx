import { Button } from '@/components/Button';
import { Menu } from '@/components/Menu';
import { SPEEDS } from './playerPersistence';
import { usePlayerStore } from './playerStore';

interface SpeedButtonProps {
  /** `md` is for the full-screen player. */
  size?: 'sm' | 'md';
}

/** How fast podcasts play. Shown only while an episode is in the player. */
export function SpeedButton({ size = 'sm' }: SpeedButtonProps) {
  const speed = usePlayerStore((s) => s.speed);
  const episode = usePlayerStore((s) => s.roomId === null && !!s.queue[s.index]?.podcast);
  if (!episode) return null;
  return (
    <Menu
      className="inline-flex shrink-0"
      items={SPEEDS.map((value) => ({
        label: `${value}×`,
        checked: value === speed,
        onSelect: () => usePlayerStore.getState().setSpeed(value),
      }))}
      trigger={({ open, toggle }) => (
        <Button
          variant={size === 'md' ? 'secondary' : 'ghost'}
          size={size}
          className="min-w-11.5 px-2! tabular-nums"
          aria-label={`Playback speed, ${speed}×`}
          title="Playback speed"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={toggle}
        >
          {speed}×
        </Button>
      )}
    />
  );
}
