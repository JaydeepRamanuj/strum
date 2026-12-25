import { describe, expect, it } from 'vitest';
import { episode, progress, series } from '@/test/podcastFixtures';
import {
  finishedCount,
  heardFraction,
  isFinished,
  isStarted,
  nextEpisode,
  resumeAt,
  skippedEpisode,
  timeLabel,
} from './progress';

const abc = series(['a', 'b', 'c']);

describe('resumeAt', () => {
  it('continues where the episode was left', () => {
    expect(resumeAt(episode('a'), progress({ a: 300 }))).toBe(300);
  });
  it('starts over when it was never played, or was left right at its end', () => {
    expect(resumeAt(episode('a'), undefined)).toBe(0);
    expect(resumeAt(episode('a'), progress({ a: 990 }))).toBe(0);
  });
});

describe('nextEpisode', () => {
  it('is the first part of a series nobody started', () => {
    expect(nextEpisode(abc, undefined)?.id).toBe('a');
  });
  it('is the part that was being played', () => {
    expect(nextEpisode(abc, progress({ a: 'done', b: 20 }, 'b'))?.id).toBe('b');
  });
  it('moves on when that part is finished', () => {
    expect(nextEpisode(abc, progress({ a: 'done', b: 'done' }, 'b'))?.id).toBe('c');
  });
  it('goes back to a skipped part once nothing is left after it', () => {
    expect(nextEpisode(abc, progress({ a: 'done', c: 'done' }, 'c'))?.id).toBe('b');
  });
  it('is the first part again when all are finished', () => {
    expect(nextEpisode(abc, progress({ a: 'done', b: 'done', c: 'done' }, 'c'))?.id).toBe('a');
  });
  it('ignores a last part that was deleted', () => {
    expect(nextEpisode(abc, progress({ a: 'done' }, 'gone'))?.id).toBe('b');
  });
  it('is null for a podcast with nothing in it', () => {
    expect(nextEpisode(series([]), undefined)).toBeNull();
  });
});

describe('skippedEpisode', () => {
  it('names the first unfinished part before the one being played', () => {
    expect(skippedEpisode(abc, progress({ a: 'done' }), 'c')?.id).toBe('b');
  });
  it('is null in order, when hearing a finished part again, and for a single', () => {
    expect(skippedEpisode(abc, progress({ a: 'done' }), 'b')).toBeNull();
    expect(skippedEpisode(abc, progress({ c: 'done' }), 'c')).toBeNull();
    expect(skippedEpisode({ ...abc, kind: 'single' }, undefined, 'c')).toBeNull();
  });
});

describe('how far a podcast is', () => {
  it('counts finished parts, and only those that still exist', () => {
    const p = progress({ a: 'done', gone: 'done', b: 5 });
    expect(finishedCount(abc, p)).toBe(1);
    expect(isStarted(abc, p)).toBe(true);
    expect(isFinished(abc, p)).toBe(false);
    expect(isStarted(abc, progress({}, 'a'))).toBe(false);
    expect(isFinished(abc, progress({ a: 'done', b: 'done', c: 'done' }))).toBe(true);
    expect(isFinished(series([]), undefined)).toBe(false);
  });
  it('gives the heard part of an episode', () => {
    expect(heardFraction(episode('a'), progress({ a: 250 }))).toBe(0.25);
    expect(heardFraction(episode('a'), progress({ a: 'done' }))).toBe(1);
    expect(heardFraction(episode('a', { durationSec: 0 }), progress({ a: 5 }))).toBe(0);
  });
  it('says how long an episode is, or how much is left', () => {
    expect(timeLabel(episode('a', { durationSec: 1800 }), undefined)).toBe('30 min');
    expect(timeLabel(episode('a', { durationSec: 1800 }), progress({ a: 1080 }))).toBe(
      '12 min left',
    );
    expect(timeLabel(episode('a', { durationSec: 1800 }), progress({ a: 'done' }))).toBe('30 min');
    expect(timeLabel(episode('a', { durationSec: 20 }), undefined)).toBe('1 min');
  });
});
