import Decimal from 'break_infinity.js';

export { Decimal };
export type DecimalSource = Decimal | number | string;

export const D = (v: DecimalSource): Decimal => (v instanceof Decimal ? v : new Decimal(v));
export const ZERO = new Decimal(0);
export const ONE = new Decimal(1);

export function dmin(a: Decimal, b: Decimal): Decimal {
  return a.lt(b) ? a : b;
}

export function dmax(a: Decimal, b: Decimal): Decimal {
  return a.gt(b) ? a : b;
}
