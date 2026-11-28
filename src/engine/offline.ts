import { BALANCE } from '../content/balance';
import { DEPT_IDS, TIER_COUNT, type DeptId } from '../content/departments';
import { D, Decimal, ZERO } from './decimal';
import { computeMods, type Mods } from './modifiers';
import { assistantActive, assistantIntervalSec, assistantReserve, present } from './present';
import { cycleSec, outputPerUnit } from './production';
import { isDeptUnlocked, perDept } from './state';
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
  for (const dept of DEPT_IDS) {
    if (!isDeptUnlocked(state, dept)) continue;
    const ds = state.depts[dept];
    const u = Array.from({ length: TIER_COUNT }, (_, k) => (outputPerUnit(state, dept, k, mods) / cycleSec(dept, k, mods)) * rateMult);
    let upper: Poly = [ds.gens[TIER_COUNT - 1].owned];
    const polys: Poly[] = new Array(TIER_COUNT);
    polys[TIER_COUNT - 1] = upper;
    for (let k = TIER_COUNT - 2; k >= 0; k--) {
      const fed = integrate(upper, u[k + 1]);
      fed[0] = ds.gens[k].owned;
      polys[k] = fed;
      upper = fed;
    }
    const resourceGain = evalPoly(integrate(polys[0], u[0]), t);
    for (let k = 0; k < TIER_COUNT - 1; k++) ds.gens[k].owned = evalPoly(polys[k], t);
    ds.resource = ds.resource.add(resourceGain);
    state.stats.produced[dept] = state.stats.produced[dept].add(resourceGain);
    produced[dept] = resourceGain;
  }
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
  const mods = computeMods(state);
  const capSec = mods.offlineCapHours * 3600;
  const credited = Math.min(away, capSec);
  const boostLeft = Math.max(0, (state.boostUntil - state.time) / 1000);
  // Event buffs do not carry into the vacation; the boost does for its remaining time.
  const baseMods = computeMods({ ...state, buffs: [], boostUntil: 0 });
  const boostFrac = Math.min(1, boostLeft / credited);
  const rateMult = mods.offlineMult * (1 + (BALANCE.boostMult - 1) * boostFrac);

  const produced = perDept(() => ZERO);
  const visBefore = state.vis;
  const auto = assistantActive(state);
  const interval = auto ? assistantIntervalSec(state.rank) : credited;
  const chunks = Math.max(1, Math.min(BALANCE.offlineChunkMax, Math.ceil(credited / interval)));
  const step = credited / chunks;
  for (let i = 0; i < chunks; i++) {
    const p = advanceContinuous(state, baseMods, step, rateMult);
    for (const d of DEPT_IDS) produced[d] = produced[d].add(p[d]);
    if (auto) for (const d of DEPT_IDS) present(state, d, baseMods, undefined, true, true, assistantReserve(state, d, baseMods));
  }

  state.time += away * 1000;
  state.morale = 100;
  state.event = null;
  state.buffs = [];
  state.nextEventAt = state.time + BALANCE.eventMinGapSec * 1000;
  for (const d of DEPT_IDS) state.depts[d].presentCooldown = 0;
  return { awaySec: away, creditedSec: credited, capped: away > capSec, produced, visGained: D(state.vis.sub(visBefore)) };
}
