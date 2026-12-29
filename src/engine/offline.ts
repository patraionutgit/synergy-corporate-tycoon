import { BALANCE } from '../content/balance';
import { DEPARTMENTS, DEPT_IDS, TIER_COUNT, type DeptId } from '../content/departments';
import { D, Decimal, ZERO } from './decimal';
import { computeMods, type Mods } from './modifiers';
import { addVis, addWork, cycleSec, isAutomated, notePeaks, outputPerUnit } from './production';
import { scheduleMail } from './mail';
import { visPerSec } from './vision';
import { isDeptUnlocked, perDept } from './state';
import { deptCritMult, deptLuck } from './advisors';
import type { GameState } from './types';

/** Polynomial with Decimal coefficients, c[i] * t^i. */
type Poly = Decimal[];

function integrate(p: Poly, scale: number): Poly {
  return [ZERO, ...p.map((c, i) => c.mul(scale / (i + 1)))];
}

function evalPoly(p: Poly, t: number): Decimal {
  let acc = ZERO;
  for (let i = p.length - 1; i >= 0; i--) acc = acc.mul(t).add(p[i]);
  return acc;
}

/**
 * Advances production analytically over `t` seconds, treating cycles as a
 * continuous rate. Tier k owned grows as a polynomial in t fed by tier k+1,
 * so the whole chain is solved exactly (degree ≤ 5) instead of ticking.
 */
export function advanceContinuous(state: GameState, mods: Mods, t: number, rateMult = 1): Record<DeptId, Decimal> {
  const produced = perDept(() => ZERO);
  if (t <= 0) return produced;
  // Departments can open while you are away (5M Coffee opens Communications...):
  // a locked department starts working from the moment its requirement is met.
  const openAtStart = perDept((d) => isDeptUnlocked(state, d));
  const opensAt: Partial<Record<DeptId, number>> = {};
  for (const dept of DEPT_IDS) {
    const t0 = openAtStart[dept] ? 0 : opensAt[dept];
    if (t0 === undefined) continue;
    const span = t - t0;
    const ds = state.depts[dept];
    // Only generators with a CV work while you are away (manual ones need taps).
    const u = Array.from({ length: TIER_COUNT }, (_, k) =>
      isAutomated(state, dept, k) ? (outputPerUnit(state, dept, k, mods) / cycleSec(dept, k, mods, state)) * rateMult * (1 + (deptCritMult(state, dept) - 1) * deptLuck(state, dept)) : 0,
    );
    let upper: Poly = [ds.gens[TIER_COUNT - 1].owned];
    const polys: Poly[] = new Array(TIER_COUNT);
    polys[TIER_COUNT - 1] = upper;
    for (let k = TIER_COUNT - 2; k >= 0; k--) {
      const fed = integrate(upper, u[k + 1]);
      fed[0] = ds.gens[k].owned;
      polys[k] = fed;
      upper = fed;
    }
    const workPoly = integrate(polys[0], u[0]);
    const work = evalPoly(workPoly, span);
    for (const child of DEPT_IDS) {
      const req = DEPARTMENTS[child].unlock;
      if (openAtStart[child] || req?.after !== dept) continue;
      const need = D(req.amount).sub(state.stats.produced[dept]);
      if (work.lt(need)) continue;
      let lo = 0;
      let hi = span;
      for (let i = 0; i < 40; i++) {
        const mid = (lo + hi) / 2;
        if (evalPoly(workPoly, mid).gte(need)) hi = mid;
        else lo = mid;
      }
      opensAt[child] = t0 + hi;
    }
    for (let k = 0; k < TIER_COUNT - 1; k++) ds.gens[k].owned = evalPoly(polys[k], span);
    addWork(state, dept, work);
    produced[dept] = work;
  }
  notePeaks(state);
  return produced;
}

export interface OfflineReport {
  awaySec: number;
  creditedSec: number;
  capped: boolean;
  produced: Record<DeptId, Decimal>;
  visGained: Decimal;
}

/**
 * Vacation: pays offline earnings for the time away (capped), restores morale.
 * Negative deltas (clock rolled back) are ignored.
 */
export function applyOffline(state: GameState, elapsedMs: number): OfflineReport | null {
  const away = Math.max(0, elapsedMs) / 1000;
  if (away < 1) return null;
  // A tap combo from the last second must not run for the whole time away.
  for (const d of DEPT_IDS) for (const g of state.depts[d].gens) g.combo = undefined;
  const mods = computeMods(state);
  const capSec = mods.offlineCapHours * 3600;
  const credited = Math.min(away, capSec);
  const boostLeft = Math.max(0, (state.boostUntil - state.time) / 1000);
  // Timed buffs do not count while away (their clock keeps running); the boost does for its remaining time.
  const baseMods = computeMods({ ...state, buffs: [], boostUntil: 0 });
  const boostFrac = Math.min(1, boostLeft / credited);
  const rateMult = mods.offlineMult * (1 + (BALANCE.boostMult - 1) * boostFrac);

  const visBefore = state.vis;
  const produced = advanceContinuous(state, baseMods, credited, rateMult);
  // VIS keeps flowing at the rate you left with (Vision levels do not change while away).
  addVis(state, visPerSec({ ...state, boostUntil: 0 }, baseMods).mul(credited * rateMult));

  state.time += away * 1000;
  state.morale = 100;
  state.buffs = state.buffs.filter((b) => state.time < b.until);
  scheduleMail(state);
  return { awaySec: away, creditedSec: credited, capped: away > capSec, produced, visGained: D(state.vis.sub(visBefore)) };
}
