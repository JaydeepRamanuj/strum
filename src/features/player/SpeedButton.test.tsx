import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import { episodeSongs } from '@/features/podcasts/episodeSongs';
import { series } from '@/test/podcastFixtures';
import type { Song } from '@/types/song';
import { usePlayerStore } from './playerStore';
import { SpeedButton } from './SpeedButton';

const [part] = episodeSongs(series(['a']));

beforeEach(() => {
  usePlayerStore.setState({ queue: [part], index: 0, roomId: null, speed: 1 });
});

it('shows the speed and changes it from a menu', () => {
  render(<SpeedButton />);
  fireEvent.click(screen.getByRole('button', { name: 'Playback speed, 1×' }));
  expect(screen.getAllByRole('menuitemradio').map((i) => i.textContent)).toEqual([
    '0.8×',
    '1×',
    '1.2×',
    '1.5×',
    '1.75×',
    '2×',
  ]);
  expect(screen.getByRole('menuitemradio', { checked: true })).toHaveFocus();
  fireEvent.click(screen.getByRole('menuitemradio', { name: '1.75×' }));
  expect(screen.getByRole('button', { name: 'Playback speed, 1.75×' })).toBeInTheDocument();
});

it('is only there for episodes, and not in a room', () => {
  usePlayerStore.setState({ queue: [{ ...part, podcast: undefined } as Song] });
  const { rerender } = render(<SpeedButton />);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
  usePlayerStore.setState({ queue: [part], roomId: 'r1' });
  rerender(<SpeedButton />);
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
