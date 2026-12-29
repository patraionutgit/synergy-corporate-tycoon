import { describe, expect, it } from 'vitest';
import { advance, newGame, promote } from '../src/engine';
import { allowsAnalytics, yearSummary } from '../src/services/analytics';

describe('analytics', () => {
  it('needs consent for storage (1) and audience statistics (9)', () => {
    expect(allowsAnalytics('11111111111')).toBe(true);
    expect(allowsAnalytics('10000000100')).toBe(true);
    expect(allowsAnalytics('01111111111')).toBe(false);
    expect(allowsAnalytics('11111111011')).toBe(false);
    expect(allowsAnalytics('')).toBe(false);
  });

  it('sums up the year: open time, total time and taps, and starts again next year', () => {
    const s = newGame(1, 0);
    advance(s, 7_200_000, 60_000);
    s.stats.activeMs = 600_400;
    s.stats.taps.kitchen = 7;
    s.stats.taps.comms = 5;
    expect(yearSummary(s)).toMatchObject({ career_year: 1, active_seconds: 600, total_hours: 2, taps: 12 });
    s.reviewReady = true;
    promote(s);
    expect(yearSummary(s)).toMatchObject({ career_year: 2, active_seconds: 0, total_hours: 0, taps: 0 });
  });
});
