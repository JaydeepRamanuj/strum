import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { usePlayerStore } from './playerStore';
import { usePlayerKeyboard } from './usePlayerKeyboard';

vi.mock('./playerApi', () => ({
  loadLastQueue: () => Promise.resolve(null),
  saveLastQueue: () => Promise.resolve(),
}));

function Page() {
  usePlayerKeyboard();
  return (
    <>
      <input type="range" aria-label="Seek" />
      <input aria-label="Title" />
    </>
  );
}

const original = usePlayerStore.getState().togglePlay;
afterEach(() => usePlayerStore.setState({ togglePlay: original }));

describe('usePlayerKeyboard', () => {
  it('plays and pauses with Space, also right after using the seek bar, but not while typing', () => {
    const togglePlay = vi.fn();
    usePlayerStore.setState({ togglePlay });
    render(<Page />);

    fireEvent.keyDown(document.body, { key: ' ' });
    fireEvent.keyDown(screen.getByRole('slider', { name: 'Seek' }), { key: ' ' });
    expect(togglePlay).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Title' }), { key: ' ' });
    expect(togglePlay).toHaveBeenCalledTimes(2);
  });
});
