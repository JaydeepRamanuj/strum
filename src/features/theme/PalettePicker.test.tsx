import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { PalettePicker } from './PalettePicker';
import { DEFAULT_PALETTE, PALETTES } from './palettes';
import { initTheme, useThemeStore } from './themeStore';

const pageColour = () => document.documentElement.style.getPropertyValue('--p-bg');

describe('PalettePicker', () => {
  beforeEach(() => {
    localStorage.clear();
    useThemeStore.setState({ paletteId: DEFAULT_PALETTE.id });
    initTheme();
  });

  it('starts with Emerald and lists every palette', () => {
    render(<PalettePicker />);
    expect(screen.getByRole('button', { name: 'Emerald' })).toHaveAttribute('aria-pressed', 'true');
    // Plus the one that follows the cover.
    expect(screen.getAllByRole('button')).toHaveLength(PALETTES.length + 1);
  });

  it('repaints the app at once and remembers the choice on this device', () => {
    render(<PalettePicker />);
    fireEvent.click(screen.getByRole('button', { name: 'Paper light' }));
    const paper = PALETTES.find((p) => p.id === 'paper')!;
    expect(pageColour()).toBe(paper.bg);
    expect(document.documentElement.style.colorScheme).toBe('light');
    expect(JSON.parse(localStorage.getItem('strum.theme')!)).toMatchObject({
      id: 'paper',
      bg: paper.bg,
    });
    expect(screen.getByRole('button', { name: 'Emerald' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });
});
