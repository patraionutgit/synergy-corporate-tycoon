import { BALANCE } from '../content/balance';
import { DEPARTMENTS, DEPT_IDS, TIER_COUNT, type DeptId } from '../content/departments';
import { D, Decimal, ZERO, dmin } from './decimal';
import type { Mods } from './modifiers';
import { isDeptUnlocked } from './state';
import type { GameState } from './types';

export function genLevelMult(state: GameState, dept: DeptId, tier: number): number {
  return 1 + (BALANCE.genUpgradePctPerLevel / 100) * state.genLevels[dept][tier];
}

/** Effective cycle duration in seconds (tier is 0-based). */
export function cycleSec(dept: DeptId, tier: number, mods: Mods): number {
  return BALANCE.cycleSec[tier] / mods.speed[dept];
}

/** Units produced per owned unit per cycle (resource for tier 0, lower-tier units otherwise). */
export function outputPerUnit(state: GameState, dept: DeptId, tier: number, mods: Mods): number {
  return DEPARTMENTS[dept].tiers[tier].output * mods.prod[dept] * genLevelMult(state, dept, tier);
}

/** Total units per second produced by a tier at the current owned count. */
export function tierRatePerSec(state: GameState, dept: DeptId, tier: number, mods: Mods): Decimal {
  const owned = state.depts[dept].gens[tier].owned;
  return owned.mul(outputPerUnit(state, dept, tier, mods) / cycleSec(dept, tier, mods));
}

/** Advances every generator by dt seconds using discrete cycles. */
export function stepProduction(state: GameState, mods: Mods, dt: number): void {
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
        ds.resource = ds.resource.add(amount);
        state.stats.produced[dept] = state.stats.produced[dept].add(amount);
      } else {
        ds.gens[tier - 1].owned = ds.gens[tier - 1].owned.add(amount);
      }
    }
  }
}

// ── Hiring ────────────────────────────────────────────────────────────

export interface UnitCost {
  vis: Decimal;
  cross?: { dept: DeptId; amount: Decimal };
}

export function unitCost(dept: DeptId, tier: number, mods: Mods): UnitCost {
  const t = DEPARTMENTS[dept].tiers[tier];
  const m = mods.cost[dept];
  return {
    vis: D(t.costVis * m),
    cross: t.cross ? { dept: t.cross.dept, amount: D(t.cross.amount * m) } : undefined,
  };
}

export function isTierUnlocked(state: GameState, dept: DeptId, tier: number): boolean {
  return isDeptUnlocked(state, dept) && state.rank >= DEPARTMENTS[dept].tiers[tier].unlockRank;
}

/** How many units can be bought right now (whole units). */
export function maxAffordable(state: GameState, dept: DeptId, tier: number, mods: Mods): Decimal {
  if (!isTierUnlocked(state, dept, tier)) return ZERO;
  const c = unitCost(dept, tier, mods);
  let n = state.vis.div(c.vis).floor();
  if (c.cross) n = dmin(n, state.depts[c.cross.dept].resource.div(c.cross.amount).floor());
  return n.lt(0) ? ZERO : n;
}

export type BuyAmount = 1 | 10 | 'max';

/** Buys up to `amount` units; returns how many were bought (0 if unaffordable). */
export function buy(state: GameState, dept: DeptId, tier: number, amount: BuyAmount | Decimal, mods: Mods): Decimal {
  const max = maxAffordable(state, dept, tier, mods);
  const n = amount === 'max' ? max : dmin(max, D(amount));
  if (n.lte(0)) return ZERO;
  const c = unitCost(dept, tier, mods);
  state.vis = state.vis.sub(c.vis.mul(n));
  if (c.cross) {
    const r = state.depts[c.cross.dept];
    r.resource = r.resource.sub(c.cross.amount.mul(n));
  }
  const gen = state.depts[dept].gens[tier];
  gen.owned = gen.owned.add(n);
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
