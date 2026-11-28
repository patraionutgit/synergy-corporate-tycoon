import { describe, expect, it } from 'vitest';
import { D, formatDuration, formatNumber } from '../src/engine';

describe('formatNumber', () => {
  it('shows small numbers in full', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(7)).toBe('7');
    expect(formatNumber(0.5)).toBe('0.5');
    expect(formatNumber(1234)).toBe('1,234');
    expect(formatNumber(9999)).toBe('9,999');
  });

  it('uses K, M, B, T with three significant digits', () => {
    expect(formatNumber(12_345)).toBe('12.3K');
    expect(formatNumber(88_000)).toBe('88.0K');
    expect(formatNumber(4_820_000)).toBe('4.82M');
    expect(formatNumber(4.82e9)).toBe('4.82B');
    expect(formatNumber(1.2e12)).toBe('1.20T');
    expect(formatNumber(999_999)).toBe('999K');
  });

  it('continues with letter pairs aa, ab, ...', () => {
    expect(formatNumber(1e15)).toBe('1.00aa');
    expect(formatNumber(2.5e18)).toBe('2.50ab');
    expect(formatNumber(D('1e90'))).toBe('1.00az');
    expect(formatNumber(D('1e93'))).toBe('1.00ba');
  });

  it('handles values beyond double precision', () => {
    expect(formatNumber(D('3.3e5000'), 'scientific')).toBe('3.30e5000');
    expect(formatNumber(D('1e5000'))).toBe('100blx');
  });

  it('supports scientific notation', () => {
    expect(formatNumber(4_820_000, 'scientific')).toBe('4.82e6');
    expect(formatNumber(1234, 'scientific')).toBe('1,234');
  });

  it('formats negatives', () => {
    expect(formatNumber(-12_345)).toBe('-12.3K');
  });
});

describe('formatDuration', () => {
  it('formats like the tab bar timers', () => {
    expect(formatDuration(5 * 86400_000)).toBe('5D 0H');
    expect(formatDuration(34 * 3600_000)).toBe('1D 10H');
    expect(formatDuration(65_000)).toBe('1M 5S');
    expect(formatDuration(-5)).toBe('0S');
  });
});
