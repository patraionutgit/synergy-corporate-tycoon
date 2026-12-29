import { BALANCE } from '../content/balance';
import { DEPT_IDS } from '../content/departments';
import { notePeaks } from './production';
import { nextInt, weighted } from './rng';
import type { GameEvent, GameState } from './types';

/** What a flying email holds: x2 passive income, more of every role, or (rarely) Stock Options. */
export type MailBonus = 'passive' | 'stack' | 'stock';

/** Next email 30–60 s from now. */
export function scheduleMail(state: GameState): void {
  state.mailUntil = 0;
  state.mailAt = state.time + nextInt(state.rng, BALANCE.mailMinGapSec, BALANCE.mailMaxGapSec) * 1000;
}

/** Sends an email across the screen when it is due, and drops one nobody tapped. */
export function stepMail(state: GameState): void {
  if (state.mailUntil) {
    if (state.time >= state.mailUntil) scheduleMail(state);
  } else if (state.time >= state.mailAt) {
    state.mailUntil = state.time + BALANCE.mailFlySec * 1000;
  }
}

/** The stack bonus gives whole units, so it needs a role with at least 10. */
const canStack = (state: GameState) => DEPT_IDS.some((d) => state.depts[d].gens.some((g) => g.owned.gte(10)));

/** Tapping the flying email: rolls its bonus. Null when it already flew away. */
export function openMail(state: GameState): MailBonus | null {
  if (!state.mailUntil || state.time >= state.mailUntil) return null;
  scheduleMail(state);
  const w = BALANCE.mailWeights;
  return weighted(state.rng, { passive: w.passive, stack: canStack(state) ? w.stack : 0, stock: w.stock });
}

/** Stock Options of the rare email: 10, +1 for every 10 years in the corporation; double with an ad. */
export function mailStockOptions(state: GameState, ad: boolean): number {
  return (BALANCE.mailStockBase + Math.floor(state.years / 10)) * (ad ? 2 : 1);
}

export const mailPassiveSec = (ad: boolean): number => (ad ? BALANCE.mailPassiveAdSec : BALANCE.mailPassiveSec);
export const mailStackPct = (ad: boolean): number => (ad ? BALANCE.mailStackAdPct : BALANCE.mailStackPct);

/** Pays an email bonus; `ad` = the bigger version, after a rewarded ad. */
export function grantMail(state: GameState, bonus: MailBonus, ad: boolean, out?: GameEvent[]): void {
  if (bonus === 'stock') {
    state.stockOptions += mailStockOptions(state, ad);
  } else if (bonus === 'stack') {
    const pct = mailStackPct(ad) / 100;
    for (const d of DEPT_IDS) for (const g of state.depts[d].gens) g.owned = g.owned.add(g.owned.mul(pct).floor());
    notePeaks(state, out);
  } else {
    // A second email while x2 is still running adds its time instead of stacking to x4.
    const ms = mailPassiveSec(ad) * 1000;
    const running = state.buffs.find((b) => b.source === 'mail' && state.time < b.until);
    if (running) running.until += ms;
    else state.buffs.push({ prodMult: 2, visMult: 2, durationSec: ms / 1000, source: 'mail', until: state.time + ms });
  }
}
