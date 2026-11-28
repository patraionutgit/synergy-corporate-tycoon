import { BALANCE } from '../content/balance';
import { DEPARTMENTS, DEPT_IDS, TIER_COUNT, type DeptId } from '../content/departments';
import { MANAGER, cvId } from '../content/cvs';
import { D, Decimal, ZERO, dmin } from './decimal';
import type { Mods } from './modifiers';
import { isDeptUnlocked } from './state';
import type { GameEvent, GameState } from './types';

/** Total CV multiplier of a generator's rate: ×2^(employee level − 1) × 2^(manager level − 1). */
export function cvMult(state: GameState, dept: DeptId, tier: number): number {
  const emp = state.cvs[cvId(dept, tier)]?.level ?? 1;
  const mgr = state.cvs[cvId(dept, MANAGER)]?.level ?? 1;
  return Math.pow(2, emp - 1 + mgr - 1);
}

/**
 * Employee CV levels make a job faster: each level halves the cycle, rounded
 * up to whole seconds and never below 1 s. Whatever the rounding loses comes
 * back as a bigger amount per cycle, so the rate still doubles exactly.
 * Coordinators: 1 per 6 s → 1 per 3 s → 1.33 per 2 s → 2.67 per 1 s → 5.33 per 1 s.
 */
function cvCycle(state: GameState, dept: DeptId, tier: number, base: number): { sec: number; amount: number } {
  const level = state.cvs[cvId(dept, tier)]?.level ?? 1;
  if (level <= 1) return { sec: base, amount: 1 };
  const ideal = base / Math.pow(2, level - 1);
  const sec = Math.min(base, Math.max(1, Math.ceil(ideal - 1e-9)));
  return { sec, amount: sec / ideal };
}

/**
 * A generator works by itself only once you own its first CV (any card, or a
 * level above 1). Until then every cycle starts with a tap.
 */
export function isAutomated(state: GameState, dept: DeptId, tier: number): boolean {
  const cv = state.cvs[cvId(dept, tier)];
  return !!cv && (cv.cards > 0 || cv.level > 1);
}

/** Effective cycle duration in seconds (tier is 0-based), including employee CV levels when `state` is given. */
export function cycleSec(dept: DeptId, tier: number, mods: Mods, state?: GameState): number {
  const base = BALANCE.cycleSec[tier] / mods.speed[dept];
  return state ? cvCycle(state, dept, tier, base).sec : base;
}

/** Units produced per owned unit per cycle (work units for tier 0, lower-tier units otherwise). */
export function outputPerUnit(state: GameState, dept: DeptId, tier: number, mods: Mods): number {
  const mgr = Math.pow(2, (state.cvs[cvId(dept, MANAGER)]?.level ?? 1) - 1);
  const amount = cvCycle(state, dept, tier, BALANCE.cycleSec[tier] / mods.speed[dept]).amount;
  return DEPARTMENTS[dept].tiers[tier].output * mods.prod[dept] * mgr * amount;
}

/** Total units per second produced by a tier at the current owned count. */
export function tierRatePerSec(state: GameState, dept: DeptId, tier: number, mods: Mods): Decimal {
  const owned = state.depts[dept].gens[tier].owned;
  return owned.mul(outputPerUnit(state, dept, tier, mods) / cycleSec(dept, tier, mods, state));
}

export function addVis(state: GameState, amount: Decimal): void {
  state.vis = state.vis.add(amount);
  state.stats.visEarned = state.stats.visEarned.add(amount);
  state.life.visEarned = state.life.visEarned.add(amount);
  state.life.careerVis = state.life.careerVis.add(amount);
}

/** Adds tier-1 work to the department's stock (spent on Vision) and the OKR counters. */
export function addWork(state: GameState, dept: DeptId, units: Decimal): void {
  state.depts[dept].resource = state.depts[dept].resource.add(units);
  state.stats.produced[dept] = state.stats.produced[dept].add(units);
}

/** Remembers the highest power of ten each generator's count reached (for the owned bar). */
export function notePeaks(state: GameState): void {
  for (const dept of DEPT_IDS) {
    for (const gen of state.depts[dept].gens) {
      if (gen.owned.lt(1)) continue;
      const exp = Math.floor(gen.owned.log10());
      if (exp > (gen.peakExp ?? -1)) gen.peakExp = exp;
    }
  }
}

/**
 * Owned bar fill in [0, 1]. The bar works in powers of ten (0–10, 10–100,
 * 1000–10,000...) and keeps the highest band reached: at 1300 it shows 3 % of
 * the 1000–10,000 band, and spending units below 1000 shows it empty.
 */
export function ownedBarFill(gen: { owned: Decimal; peakExp?: number }): number {
  const o = gen.owned.floor();
  const k = Math.max(gen.peakExp ?? -1, o.gte(1) ? Math.floor(o.log10()) : -1);
  if (k < 0) return 0;
  const lo = k === 0 ? 0 : Math.pow(10, k);
  const hi = Math.pow(10, k + 1);
  return Math.max(0, Math.min(1, o.sub(lo).div(hi - lo).toNumber()));
}

/** Advances every generator by dt seconds using discrete cycles. Tier 1 adds work to the stock. */
export function stepProduction(state: GameState, mods: Mods, dt: number, out?: GameEvent[]): void {
  for (const dept of DEPT_IDS) {
    if (!isDeptUnlocked(state, dept)) continue;
    const ds = state.depts[dept];
    // Bottom-up so units created this step start working next step.
    for (let tier = 0; tier < TIER_COUNT; tier++) {
      const gen = ds.gens[tier];
      if (gen.owned.lte(0)) {
        gen.progress = 0;
        gen.running = false;
        continue;
      }
      const auto = isAutomated(state, dept, tier);
      if (!auto && !gen.running) continue; // waits for a tap
      gen.progress += dt / cycleSec(dept, tier, mods, state);
      if (gen.progress < 1) continue;
      // Automated: every finished cycle pays. Manual: one cycle, then it stops until the next tap.
      const cycles = auto ? Math.floor(gen.progress) : 1;
      gen.progress = auto ? gen.progress - cycles : 0;
      if (!auto) gen.running = false;
      const amount = gen.owned.mul(outputPerUnit(state, dept, tier, mods) * cycles);
      if (tier === 0) {
        addWork(state, dept, amount);
        out?.push({ type: 'payout', dept, units: amount });
      } else {
        ds.gens[tier - 1].owned = ds.gens[tier - 1].owned.add(amount);
      }
    }
  }
  notePeaks(state);
}

/**
 * Tapping a generator: a manual one that is idle starts a cycle; one that is
 * already working skips part of its current cycle (pays out next tick if it completes).
 */
export function tapGenerator(state: GameState, dept: DeptId, tier: number, mods: Mods): boolean {
  const gen = state.depts[dept].gens[tier];
  if (!isDeptUnlocked(state, dept) || gen.owned.lte(0)) return false;
  if (!isAutomated(state, dept, tier) && !gen.running) {
    gen.running = true;
    gen.progress = 0;
  } else {
    gen.progress = Math.min(gen.progress + BALANCE.tapSkipSec / cycleSec(dept, tier, mods, state), 1);
  }
  state.stats.taps[dept] += 1;
  state.life.taps += 1;
  return true;
}

// ── Hiring ────────────────────────────────────────────────────────────

export interface UnitCost {
  /** VIS price of the next unit (tier 1 only; higher tiers cost no VIS). */
  vis: Decimal;
  /** Units of the tier below consumed by the next unit (tier 2 and up). */
  prev: Decimal;
}

const bought = (state: GameState, dept: DeptId, tier: number) => state.depts[dept].gens[tier].bought ?? 0;

/**
 * What a tier is paid with: tier 1 with VIS, every higher tier only with units
 * of the tier below. The price of the next unit is base × growth^bought.
 */
function basePrice(dept: DeptId, tier: number, mods: Mods): number {
  const t = DEPARTMENTS[dept].tiers[tier];
  return (tier === 0 ? t.costVis : t.costPrev) * mods.cost[dept];
}

/** Price of the next unit (× card discounts). */
export function unitCost(dept: DeptId, tier: number, mods: Mods, state?: GameState): UnitCost {
  const n = state ? bought(state, dept, tier) : 0;
  const price = D(BALANCE.costGrowth[tier]).pow(n).mul(basePrice(dept, tier, mods));
  return tier === 0 ? { vis: price, prev: ZERO } : { vis: ZERO, prev: price };
}

/** Total price of the next `n` units (geometric series), in VIS for tier 1, in tier k-1 units otherwise. */
export function bulkCost(state: GameState, dept: DeptId, tier: number, n: Decimal, mods: Mods): Decimal {
  const g = BALANCE.costGrowth[tier];
  const c = unitCost(dept, tier, mods, state);
  return (tier === 0 ? c.vis : c.prev).mul(D(g).pow(n).sub(1)).div(g - 1);
}

/** What the player can spend on this tier: VIS for tier 1, owned units of the tier below otherwise. */
function budget(state: GameState, dept: DeptId, tier: number): Decimal {
  return tier === 0 ? state.vis : state.depts[dept].gens[tier - 1].owned;
}

export function isTierUnlocked(state: GameState, dept: DeptId, tier: number): boolean {
  return isDeptUnlocked(state, dept) && state.rank >= DEPARTMENTS[dept].tiers[tier].unlockRank;
}

/** How many units can be bought right now (whole units), optionally with only a share of the budget. */
export function maxAffordable(state: GameState, dept: DeptId, tier: number, mods: Mods, share = 1): Decimal {
  if (!isTierUnlocked(state, dept, tier)) return ZERO;
  const c = unitCost(dept, tier, mods, state);
  const first = tier === 0 ? c.vis : c.prev;
  const money = budget(state, dept, tier).mul(share);
  if (money.lt(first)) return ZERO;
  // Largest n with first × (g^n − 1)/(g − 1) ≤ budget.
  const g = BALANCE.costGrowth[tier];
  let n = D(money.mul(g - 1).div(first).add(1).log10() / Math.log10(g)).floor();
  while (n.gt(0) && bulkCost(state, dept, tier, n, mods).gt(money)) n = n.sub(1); // float guard
  return n.lt(0) ? ZERO : n;
}

/** Buy button steps: fixed counts, or a share of what you can spend (VIS, or the tier below). */
export type BuyAmount = 1 | 10 | 100 | '1%' | '10%' | 'max';
export const BUY_AMOUNTS: BuyAmount[] = [1, 10, 100, '1%', '10%', 'max'];

/**
 * Units a buy step would hire right now. Fixed counts are capped by what you
 * can afford; 1% / 10% spend that share of the budget, at least 1 unit.
 */
export function buyCount(state: GameState, dept: DeptId, tier: number, amount: BuyAmount | Decimal, mods: Mods): Decimal {
  const max = maxAffordable(state, dept, tier, mods);
  if (amount === 'max') return max;
  if (amount === '1%' || amount === '10%') {
    if (max.lte(0)) return ZERO;
    return maxAffordable(state, dept, tier, mods, amount === '1%' ? 0.01 : 0.1).max(1);
  }
  return dmin(max, D(amount));
}

/** Buys up to `amount` units; returns how many were bought (0 if unaffordable). */
export function buy(state: GameState, dept: DeptId, tier: number, amount: BuyAmount | Decimal, mods: Mods): Decimal {
  const n = buyCount(state, dept, tier, amount, mods);
  if (n.lte(0)) return ZERO;
  const total = bulkCost(state, dept, tier, n, mods);
  const gens = state.depts[dept].gens;
  if (tier === 0) state.vis = state.vis.sub(total).max(0);
  else gens[tier - 1].owned = gens[tier - 1].owned.sub(total).max(0);
  gens[tier].owned = gens[tier].owned.add(n);
  gens[tier].bought = (gens[tier].bought ?? 0) + n.toNumber();
  notePeaks(state);
  return n;
}

