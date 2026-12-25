import { describe, expect, it } from 'vitest';
import { formatTimeAgo } from './formatters';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const now = Date.UTC(2026, 11, 25, 12);

describe('formatTimeAgo', () => {
  it.each([
    [0, 'Just now'],
    [-5 * MIN, 'Just now'],
    [59_000, 'Just now'],
    [MIN, '1 min ago'],
    [59 * MIN, '59 min ago'],
    [HOUR, '1 hr ago'],
    [23 * HOUR, '23 hr ago'],
    [DAY, '1 day ago'],
    [6 * DAY, '6 days ago'],
  ])('%d ms → %s', (ago, label) => {
    expect(formatTimeAgo(now - ago, now)).toBe(label);
  });

  it('shows a date from a week on, with the year only when it differs', () => {
    expect(formatTimeAgo(Date.UTC(2026, 11, 3, 12), now)).toMatch(/Dec/);
    expect(formatTimeAgo(Date.UTC(2026, 11, 3, 12), now)).not.toMatch(/2026/);
    expect(formatTimeAgo(Date.UTC(2025, 11, 3, 12), now)).toMatch(/2025/);
  });

  it('shows nothing for an unknown time', () => {
    expect(formatTimeAgo(0, now)).toBe('');
  });
});
