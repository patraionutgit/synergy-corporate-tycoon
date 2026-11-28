import { D, Decimal, type DecimalSource } from './decimal';

export type Notation = 'letters' | 'scientific';

const SUFFIXES = ['', 'K', 'M', 'B', 'T'];

/** Suffix for groups of 1000 beyond T: aa, ab, ... az, ba, ... zz, then aaa... */
function letterSuffix(group: number): string {
  if (group < SUFFIXES.length) return SUFFIXES[group];
  let n = group - SUFFIXES.length; // 0 => aa
  let len = 2;
  let span = 26 * 26;
  while (n >= span) {
    n -= span;
    len += 1;
    span *= 26;
  }
  let s = '';
  for (let i = 0; i < len; i++) {
    s = String.fromCharCode(97 + (n % 26)) + s;
    n = Math.floor(n / 26);
  }
  return s;
}

function threeSig(mantissa: number): string {
  // mantissa in [1, 1000)
  if (mantissa >= 100) return Math.floor(mantissa).toString();
  if (mantissa >= 10) return (Math.floor(mantissa * 10) / 10).toFixed(1);
  return (Math.floor(mantissa * 100) / 100).toFixed(2);
}

/**
 * 1,234 → 12.3K → 4.82M → 4.82B → 1.20T → 1.00aa ...
 * Values below 10,000 are shown in full with thousands separators.
 * Fractions below 10 keep one decimal ("0.5") so slow rates stay readable.
 */
export function formatNumber(value: DecimalSource, notation: Notation = 'letters'): string {
  const v = D(value);
  if (v.lt(0)) return '-' + formatNumber(v.neg(), notation);
  if (v.lt(10)) {
    const n = v.toNumber();
    if (n === 0) return '0';
    if (Number.isInteger(n)) return n.toString();
    return n < 0.1 ? n.toFixed(2) : (Math.floor(n * 10) / 10).toString();
  }
  if (v.lt(10000)) return Math.floor(v.toNumber()).toLocaleString('en-US');
  const exp = v.exponent;
  if (notation === 'scientific') {
    return `${(Math.floor(v.mantissa * 100) / 100).toFixed(2)}e${exp}`;
  }
  const group = Math.floor(exp / 3);
  const mant = v.mantissa * Math.pow(10, exp - group * 3);
  // Guard against floating point pushing 999.99 → 1000
  if (mant >= 1000) return threeSig(mant / 1000) + letterSuffix(group + 1);
  return threeSig(mant) + letterSuffix(group);
}

/** Whole numbers only (counts of generators, OKR progress). */
export function formatInt(value: DecimalSource, notation: Notation = 'letters'): string {
  const v = D(value);
  return formatNumber(v.lt(10000) ? v.floor() : v, notation);
}

/** "1D 10H", "5H 12M", "3M 20S", "45S" */
export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}D ${h}H`;
  if (h > 0) return `${h}H ${m}M`;
  if (m > 0) return `${m}M ${sec}S`;
  return `${sec}S`;
}

export const isDecimal = (v: unknown): v is Decimal => v instanceof Decimal;
