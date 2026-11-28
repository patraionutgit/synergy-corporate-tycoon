import { BALANCE } from '../content/balance';
import { DEPARTMENTS, DEPT_IDS, TIER_COUNT, type DeptId } from '../content/departments';
import { D, Decimal, ZERO, dmin } from './decimal';
import type { Mods } from './modifiers';
import { isDeptUnlocked } from './state';
import type { GameEvent, GameState } from './types';

export function genLevelMult(state: GameState, dept: DeptId, tier: number): number {
  return 1 + (BALANCE.genUpgradePctPerLevel / 100) * state.genLevels[dept][tier];
}

/** Effective cycle duration in seconds (tier is 0-based). */
export function cycleSec(dept: DeptId, tier: number, mods: Mods): number {
  return BALANCE.cycleSec[tier] / mods.speed[dept];
}

/** Units produced per owned unit per cycle (work units for tier 0, lower-tier units otherwise). */
export function outputPerUnit(state: GameState, dept: DeptId, tier: number, mods: Mods): number {
  return DEPARTMENTS[dept].tiers[tier].output * mods.prod[dept] * genLevelMult(state, dept, tier);
}

/** Total units per second produced by a tier at the current owned count. */
export function tierRatePerSec(state: GameState, dept: DeptId, tier: number, mods: Mods): Decimal {
  const owned = state.depts[dept].gens[tier].owned;
  return owned.mul(outputPerUnit(state, dept, tier, mods) / cycleSec(dept, tier, mods));
}

/** VIS earned per work unit (rank multiplier and Visibility buffs included). */
export function visPerUnit(dept: DeptId, mods: Mods): number {
  return DEPARTMENTS[dept].visPerUnit * mods.vis[dept];
}

/** Current VIS per second of one department (from its tier 1). */
export function deptVisPerSec(state: GameState, dept: DeptId, mods: Mods): Decimal {
  if (!isDeptUnlocked(state, dept)) return ZERO;
  return tierRatePerSec(state, dept, 0, mods).mul(visPerUnit(dept, mods));
}

export function totalVisPerSec(state: GameState, mods: Mods): Decimal {
  let total = ZERO;
  for (const d of DEPT_IDS) total = total.add(deptVisPerSec(state, d, mods));
  return total;
}

export function addVis(state: GameState, amount: Decimal): void {
  state.vis = state.vis.add(amount);
  state.stats.visEarned = state.stats.visEarned.add(amount);
  state.life.visEarned = state.life.visEarned.add(amount);
  state.life.careerVis = state.life.careerVis.add(amount);
}

/** Records produced work and pays its Visibility. */
export function payWork(state: GameState, dept: DeptId, units: Decimal, mods: Mods): Decimal {
  state.stats.produced[dept] = state.stats.produced[dept].add(units);
  const vis = units.mul(visPerUnit(dept, mods));
  addVis(state, vis);
  return vis;
}

/** Advances every generator by dt seconds using discrete cycles. Tier 1 pays VIS directly. */
export function stepProduction(state: GameState, mods: Mods, dt: number, out?: GameEvent[]): void {
  for (const dept of DEPT_IDS) {
    if (!isDeptUnlocked(state, dept)) continue;
    const ds = state.depts[dept];
    // Bottom-up so units created this step start working next step.
    for (let tier = 0; tier < TIER_COUNT; tier++) {
      const gen = ds.gens[tier];
      if (gen.owned.lte(0)) {
        gen.progress = 0;
        continue;
      }
      gen.progress += dt / cycleSec(dept, tier, mods);
      if (gen.progress < 1) continue;
      const cycles = Math.floor(gen.progress);
      gen.progress -= cycles;
      const amount = gen.owned.mul(outputPerUnit(state, dept, tier, mods) * cycles);
      if (tier === 0) {
        const vis = payWork(state, dept, amount, mods);
        out?.push({ type: 'payout', dept, vis });
      } else {
        ds.gens[tier - 1].owned = ds.gens[tier - 1].owned.add(amount);
      }
    }
  }
}

/** Tapping a generator skips part of its current cycle (pays out next tick if it completes). */
export function tapGenerator(state: GameState, dept: DeptId, tier: number, mods: Mods): boolean {
  const gen = state.depts[dept].gens[tier];
  if (!isDeptUnlocked(state, dept) || gen.owned.lte(0)) return false;
  gen.progress += BALANCE.tapSkipSec / cycleSec(dept, tier, mods);
  state.stats.taps[dept] += 1;
  state.life.taps += 1;
  return true;
}

// ── Hiring ────────────────────────────────────────────────────────────

export interface UnitCost {
  /** VIS price of the next unit. */
  vis: Decimal;
  /** Units of the tier below consumed per unit (tier 2 and up). */
  prev: Decimal;
}

const bought = (state: GameState, dept: DeptId, tier: number) => state.depts[dept].gens[tier].bought ?? 0;

/** Price of the next unit: base × growth^bought (× card discounts). */
export function unitCost(dept: DeptId, tier: number, mods: Mods, state?: GameState): UnitCost {
  const t = DEPARTMENTS[dept].tiers[tier];
  const n = state ? bought(state, dept, tier) : 0;
  return { vis: D(BALANCE.costGrowth[tier]).pow(n).mul(t.costVis * mods.cost[dept]), prev: D(t.costPrev) };
}

/** Total VIS price of the next `n` units (geometric series). */
export function bulkCost(state: GameState, dept: DeptId, tier: number, n: Decimal, mods: Mods): Decimal {
  const g = BALANCE.costGrowth[tier];
  return unitCost(dept, tier, mods, state).vis.mul(D(g).pow(n).sub(1)).div(g - 1);
}

export function isTierUnlocked(state: GameState, dept: DeptId, tier: number): boolean {
  return isDeptUnlocked(state, dept) && state.rank >= DEPARTMENTS[dept].tiers[tier].unlockRank;
}

/** How many units can be bought right now (whole units). */
export function maxAffordable(state: GameState, dept: DeptId, tier: number, mods: Mods): Decimal {
  if (!isTierUnlocked(state, dept, tier)) return ZERO;
  const c = unitCost(dept, tier, mods, state);
  if (state.vis.lt(c.vis)) return ZERO;
  // Largest n with first × (g^n − 1)/(g − 1) ≤ VIS.
  const g = BALANCE.costGrowth[tier];
  let n = D(state.vis.mul(g - 1).div(c.vis).add(1).log10() / Math.log10(g)).floor();
  while (n.gt(0) && bulkCost(state, dept, tier, n, mods).gt(state.vis)) n = n.sub(1); // float guard
  if (tier > 0 && c.prev.gt(0)) n = dmin(n, state.depts[dept].gens[tier - 1].owned.div(c.prev).floor());
  return n.lt(0) ? ZERO : n;
}

export type BuyAmount = 1 | 10 | 'max';

/** Buys up to `amount` units; returns how many were bought (0 if unaffordable). */
export function buy(state: GameState, dept: DeptId, tier: number, amount: BuyAmount | Decimal, mods: Mods): Decimal {
  const max = maxAffordable(state, dept, tier, mods);
  const n = amount === 'max' ? max : dmin(max, D(amount));
  if (n.lte(0)) return ZERO;
  const c = unitCost(dept, tier, mods, state);
  state.vis = state.vis.sub(bulkCost(state, dept, tier, n, mods)).max(0);
  const gens = state.depts[dept].gens;
  if (tier > 0) gens[tier - 1].owned = gens[tier - 1].owned.sub(c.prev.mul(n));
  gens[tier].owned = gens[tier].owned.add(n);
  gens[tier].bought = (gens[tier].bought ?? 0) + n.toNumber();
  return n;
}

// ── Insights upgrades on generators ───────────────────────────────────

export function genUpgradeCost(state: GameState, dept: DeptId, tier: number): number {
  const lvl = state.genLevels[dept][tier];
  return Math.ceil(BALANCE.genUpgradeCostBase * (tier + 1) * Math.pow(BALANCE.genUpgradeCostGrowth, lvl));
}

export function upgradeGen(state: GameState, dept: DeptId, tier: number): boolean {
  const cost = genUpgradeCost(state, dept, tier);
  if (state.insights < cost || !isTierUnlocked(state, dept, tier)) return false;
  state.insights -= cost;
  state.genLevels[dept][tier] += 1;
  state.stats.genUpgrades += 1;
  return true;
}
