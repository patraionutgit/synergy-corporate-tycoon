import { BALANCE } from '../content/balance';
import { DEPARTMENTS, DEPT_IDS, TIER_COUNT, type DeptId } from '../content/departments';
import { MANAGER, cvId } from '../content/cvs';
import { D, Decimal, ZERO, dmin } from './decimal';
import type { Mods } from './modifiers';
import { deptCritMult, deptLuck, productionAdvisorMult } from './advisors';
import { nextFloat } from './rng';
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

/** The combo built by tapping, before TAP x10 (1 when there is no combo). */
function comboBase(state: GameState, dept: DeptId, tier: number): number {
  const g = state.depts[dept].gens[tier];
  if (!g.combo || g.comboAt === undefined || state.time - g.comboAt > BALANCE.comboWindowMs) return 1;
  return g.combo;
}

/** x10 on every tap combo while TAP x10 runs. */
export function tapBoost(state: GameState): number {
  return state.time < state.tapBoostUntil ? BALANCE.tapBoostMult : 1;
}

/** Tap combo multiplier of a role right now (1 when there is no combo): x5 is x50 with TAP x10. */
export function comboMult(state: GameState, dept: DeptId, tier: number): number {
  const c = comboBase(state, dept, tier);
  return c > 1 ? c * tapBoost(state) : 1;
}

/**
 * Effective cycle duration in seconds (tier is 0-based), including employee CV
 * levels when `state` is given. A tap combo divides a slow cycle (24 s at x5
 * is 4.8 s); a role already at the 1 s cycle gets the combo as output instead.
 * TAP x10 always goes to the output: a cycle of milliseconds would lose most of it.
 */
export function cycleSec(dept: DeptId, tier: number, mods: Mods, state?: GameState): number {
  const base = BALANCE.cycleSec[tier] / mods.speed[dept];
  if (!state) return base;
  const sec = cvCycle(state, dept, tier, base).sec;
  return sec > BALANCE.fastCycleSec ? sec / comboBase(state, dept, tier) : sec;
}

/** Units produced per owned unit per cycle (work units for tier 0, lower-tier units otherwise). */
export function outputPerUnit(state: GameState, dept: DeptId, tier: number, mods: Mods): number {
  const mgr = Math.pow(2, (state.cvs[cvId(dept, MANAGER)]?.level ?? 1) - 1);
  const cyc = cvCycle(state, dept, tier, BALANCE.cycleSec[tier] / mods.speed[dept]);
  const combo = comboBase(state, dept, tier);
  const amount = cyc.amount * (cyc.sec <= BALANCE.fastCycleSec ? combo : 1) * (combo > 1 ? tapBoost(state) : 1);
  const boost = Math.pow(BALANCE.levelBoost, state.depts[dept].gens[tier].boosts ?? 0);
  return DEPARTMENTS[dept].tiers[tier].output * mods.prod[dept] * mgr * amount * productionAdvisorMult(state) * boost;
}

/** What one cycle of a tier pays, as a whole number (rounded up: 84 × 1.1 pays 93). */
export function perCyclePayout(state: GameState, dept: DeptId, tier: number, mods: Mods): Decimal {
  return state.depts[dept].gens[tier].owned.mul(outputPerUnit(state, dept, tier, mods)).ceil();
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

/** Insights a role pays for each new power of ten it reaches: (department index + 1) × (tier + 1). */
export function levelInsights(dept: DeptId, tier: number): number {
  return (DEPT_IDS.indexOf(dept) + 1) * (tier + 1) * BALANCE.levelInsightsPerDept;
}

/**
 * Remembers the highest power of ten each generator's count reached this year
 * (for the owned bar) and earns Insights for every new one: going from 9 to 10
 * Interns earns 1, 99 → 100 one more, 10 Coordinators 2... They wait on the
 * role until you tap to collect them. Old saves without a record are noted silently.
 */
export function notePeaks(state: GameState, out?: GameEvent[]): void {
  DEPT_IDS.forEach((dept) => {
    state.depts[dept].gens.forEach((gen, tier) => {
      if (gen.owned.lt(1)) return;
      const exp = Math.floor(gen.owned.log10());
      if (gen.peakExp === undefined) {
        gen.peakExp = exp;
        return;
      }
      if (exp <= gen.peakExp) return;
      const levels = exp - Math.max(0, gen.peakExp);
      gen.peakExp = exp;
      if (levels <= 0) return;
      const insights = levels * levelInsights(dept, tier);
      gen.pendingInsights = (gen.pendingInsights ?? 0) + insights;
      gen.boosts = (gen.boosts ?? 0) + levels;
      out?.push({ type: 'levelUp', dept, tier, count: exp, insights });
    });
  });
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

/** Collects the Insights waiting on a role. Returns how many. */
export function collectInsights(state: GameState, dept: DeptId, tier: number): number {
  const gen = state.depts[dept].gens[tier];
  const n = gen.pendingInsights ?? 0;
  if (n <= 0) return 0;
  state.insights += n;
  state.stats.insightsEarned = (state.stats.insightsEarned ?? 0) + n;
  gen.pendingInsights = 0;
  return n;
}

/** Collects every role's waiting Insights (end of the year, so nothing is lost). */
export function collectAllInsights(state: GameState): number {
  let total = 0;
  for (const dept of DEPT_IDS) state.depts[dept].gens.forEach((_, tier) => (total += collectInsights(state, dept, tier)));
  return total;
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
      const cyc = cycleSec(dept, tier, mods, state);
      // Automated roles at the 1 s cycle (by CV levels, not a tap combo) pay a quarter cycle 4 times a second.
      const fast = cvCycle(state, dept, tier, BALANCE.cycleSec[tier] / mods.speed[dept]).sec <= BALANCE.fastCycleSec;
      const parts = auto && fast ? BALANCE.fastPayoutsPerSec : 1;
      gen.progress += (dt * parts) / cyc;
      if (gen.progress < 1) continue;
      // Automated: every finished cycle pays. Manual: one cycle, then it stops until the next tap.
      const cycles = auto ? Math.floor(gen.progress) : 1;
      gen.progress = auto ? gen.progress - cycles : 0;
      if (!auto) gen.running = false;
      // Luck: a chance of a critical strike (x3, more with the Crisis Manager CV).
      const lucky = nextFloat(state.rng) < deptLuck(state, dept);
      const mult = lucky ? deptCritMult(state, dept) : 1;
      const amount = perCyclePayout(state, dept, tier, mods).mul((cycles / parts) * mult);
      if (tier === 0) {
        addWork(state, dept, amount);
        out?.push({ type: 'payout', dept, tier, units: amount, lucky, mult });
      } else {
        ds.gens[tier - 1].owned = ds.gens[tier - 1].owned.add(amount);
        if (lucky) out?.push({ type: 'payout', dept, tier, units: amount, lucky, mult });
      }
    }
  }
  notePeaks(state, out);
}

/**
 * Highest tap combo of a role: x3 on the newest role unlocked in its
 * department, x4 on the one before, x5 before that, and so on.
 */
export function comboMaxFor(state: GameState, dept: DeptId, tier: number): number {
  const newest = Math.max(0, (state.depts[dept].tiersOpen ?? 1) - 1);
  return BALANCE.comboMax + Math.max(0, newest - tier);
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
  // Combo: taps less than a second apart add x0.2, up to x3 on the newest role (x4, x5... on older ones).
  gen.combo = Math.min(comboMaxFor(state, dept, tier), comboBase(state, dept, tier) + BALANCE.comboStep);
  gen.comboAt = state.time;
  state.stats.taps[dept] += 1;
  state.life.taps += 1;
  return true;
}

// ── Hiring ────────────────────────────────────────────────────────────

/** Department work stock (Coffee, Emails...) a unit of a role costs; higher roles cost much more. */
export function hireResCost(tier: number): number {
  return BALANCE.hireResBase * Math.pow(BALANCE.hireResGrowth, tier);
}

/** Work stock that the next `n` units of a role cost. */
export function bulkResCost(n: Decimal, tier: number): Decimal {
  return n.mul(hireResCost(tier));
}

export interface UnitCost {
  /** VIS price of the next unit (see hireVisCost: Intern 1, Coordinator 2...; Emails start at 2). */
  vis: Decimal;
  /** Units of the tier below consumed by the next unit (tier 2 and up). */
  prev: Decimal;
  /** Department work stock (Coffee, Emails...) the next unit costs. */
  res: Decimal;
}

const bought = (state: GameState, dept: DeptId, tier: number) => state.depts[dept].gens[tier].bought ?? 0;

/**
 * Every unit costs 1 VIS; tiers 2+ also cost units of the tier below
 * (Coordinator = 1 VIS + 10 Interns). The unit price is base × growth^bought
 * (growth is 1 right now: prices stay flat).
 */
function prevBase(dept: DeptId, tier: number, mods: Mods): number {
  return DEPARTMENTS[dept].tiers[tier].costPrev * mods.cost[dept];
}

/**
 * VIS a unit of a role costs: the role's place plus the department's.
 * Kitchen: Intern 1, Coordinator 2, ... Emails start at 2 (Junior 2, Senior 3...),
 * Controlling at 3, Strategy at 4, Meetings at 5. It never grows with buying.
 */
export function hireVisCost(dept: DeptId, tier: number): number {
  return BALANCE.hireVis * (DEPT_IDS.indexOf(dept) + tier + 1);
}

/** Price of the next unit (× card discounts on the lower-tier part). */
export function unitCost(dept: DeptId, tier: number, mods: Mods, state?: GameState): UnitCost {
  const n = state ? bought(state, dept, tier) : 0;
  const prev = tier === 0 ? ZERO : dmin(D(BALANCE.costGrowth[tier]).pow(n).mul(prevBase(dept, tier, mods)), D(BALANCE.prevCostCap));
  return { vis: D(hireVisCost(dept, tier)), prev, res: D(hireResCost(tier)) };
}

/**
 * How many more units still pay the growing price before the unit price hits
 * the cap (prevCostCap); after that every unit costs the cap.
 */
function unitsBeforeCap(first: Decimal, g: number): Decimal | null {
  if (first.gte(BALANCE.prevCostCap)) return ZERO;
  if (g === 1) return null; // never reaches the cap
  return D(Math.ceil(Math.log10(BALANCE.prevCostCap / first.toNumber()) / Math.log10(g)));
}

/** Units of the tier below that the next `n` units cost (geometric series up to the cap, then flat; 0 for tier 1). */
export function bulkPrevCost(state: GameState, dept: DeptId, tier: number, n: Decimal, mods: Mods): Decimal {
  if (tier === 0) return ZERO;
  const g = BALANCE.costGrowth[tier];
  const first = unitCost(dept, tier, mods, state).prev;
  const before = unitsBeforeCap(first, g);
  const growing = before === null ? n : dmin(n, before);
  const geo = g === 1 ? first.mul(growing) : first.mul(D(g).pow(growing).sub(1)).div(g - 1);
  return geo.add(n.sub(growing).mul(BALANCE.prevCostCap));
}

/** VIS that the next `n` units of a role cost. */
export function bulkVisCost(n: Decimal, dept: DeptId, tier: number): Decimal {
  return n.mul(hireVisCost(dept, tier));
}

/** The main price of `n` units: VIS for tier 1, units of the tier below for higher tiers. */
export function bulkCost(state: GameState, dept: DeptId, tier: number, n: Decimal, mods: Mods): Decimal {
  return tier === 0 ? bulkVisCost(n, dept, tier) : bulkPrevCost(state, dept, tier, n, mods);
}

/** Tier allowed by your years in the corporation (higher tiers come with the years). */
export function isTierRankOpen(state: GameState, dept: DeptId, tier: number): boolean {
  return state.years >= DEPARTMENTS[dept].tiers[tier].unlockYear;
}

/** Tier unlocked with saved work this year. */
export function isTierOpened(state: GameState, dept: DeptId, tier: number): boolean {
  return tier < (state.depts[dept].tiersOpen ?? 1);
}

export function isTierUnlocked(state: GameState, dept: DeptId, tier: number): boolean {
  return isDeptUnlocked(state, dept) && isTierRankOpen(state, dept, tier) && isTierOpened(state, dept, tier);
}

/**
 * Roles shown in the office: everything discovered so far (this year or any
 * earlier one) plus the next role, so the list grows as you unlock.
 */
export function visibleTierCount(state: GameState, dept: DeptId): number {
  const highest = Math.max(state.discovered[dept] ?? 0, (state.depts[dept].tiersOpen ?? 1) - 1);
  return Math.min(TIER_COUNT, highest + 2);
}

/** Saved work needed to unlock a tier ("Save 200 Coffee to unlock Coordinators"). */
export function tierUnlockCost(tier: number): number {
  return BALANCE.tierUnlockCost[tier] ?? 0;
}

/** The next locked tier can be unlocked: the one right after the open ones, allowed by rank, with enough saved work. */
export function canUnlockTier(state: GameState, dept: DeptId, tier: number): boolean {
  const ds = state.depts[dept];
  return (
    isDeptUnlocked(state, dept) &&
    tier === (ds.tiersOpen ?? 1) &&
    tier < TIER_COUNT &&
    isTierRankOpen(state, dept, tier) &&
    ds.resource.gte(tierUnlockCost(tier))
  );
}

/** Spends the saved work and unlocks the tier for the rest of the year. */
export function unlockTier(state: GameState, dept: DeptId, tier: number): boolean {
  if (!canUnlockTier(state, dept, tier)) return false;
  const ds = state.depts[dept];
  ds.resource = ds.resource.sub(tierUnlockCost(tier)).max(0);
  ds.tiersOpen = tier + 1;
  // Unlocking hands you the first unit of the role.
  if (ds.gens[tier].owned.lt(1)) ds.gens[tier].owned = D(1);
  state.discovered[dept] = Math.max(state.discovered[dept] ?? 0, tier);
  return true;
}

/** How many units can be bought right now (whole units), optionally with only a share of the budget. */
export function maxAffordable(state: GameState, dept: DeptId, tier: number, mods: Mods, share = 1): Decimal {
  if (!isTierUnlocked(state, dept, tier)) return ZERO;
  const resCost = hireResCost(tier);
  const byVisOnly = state.vis.mul(share).div(hireVisCost(dept, tier)).floor();
  const byVis = resCost > 0 ? dmin(byVisOnly, state.depts[dept].resource.mul(share).div(resCost).floor()) : byVisOnly;
  if (tier === 0) return byVis.max(0);
  const first = unitCost(dept, tier, mods, state).prev;
  const money = state.depts[dept].gens[tier - 1].owned.mul(share);
  if (money.lt(first)) return ZERO;
  const g = BALANCE.costGrowth[tier];
  const growing = unitsBeforeCap(first, g);
  const growingCost = growing === null ? null : bulkPrevCost(state, dept, tier, growing, mods);
  let n: Decimal;
  if (growing !== null && growingCost !== null && money.gte(growingCost)) n = growing.add(money.sub(growingCost).div(BALANCE.prevCostCap).floor());
  else n = g === 1 ? money.div(first).floor() : D(money.mul(g - 1).div(first).add(1).log10() / Math.log10(g)).floor();
  // Float guard. Steps down by at least a billionth of n: above ~1e16, n - 1 === n and the loop would never end.
  while (n.gt(0) && bulkPrevCost(state, dept, tier, n, mods).gt(money)) n = n.sub(D(1).max(n.mul(1e-9).floor()));
  return dmin(byVis, n.max(0));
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

/** A purchase that adds under 0.1 % to a stack of at least 1,000 (e.g. 600 more on top of 1M). */
export function isPointlessBuy(state: GameState, dept: DeptId, tier: number, n: Decimal): boolean {
  const owned = state.depts[dept].gens[tier].owned;
  return owned.gte(1000) && n.gt(0) && n.div(owned).lt(0.001);
}

/** Buys up to `amount` units; returns how many were bought (0 if unaffordable). */
export function buy(state: GameState, dept: DeptId, tier: number, amount: BuyAmount | Decimal, mods: Mods, out?: GameEvent[]): Decimal {
  const n = buyCount(state, dept, tier, amount, mods);
  if (n.lte(0)) return ZERO;
  const gens = state.depts[dept].gens;
  state.vis = state.vis.sub(bulkVisCost(n, dept, tier)).max(0);
  state.depts[dept].resource = state.depts[dept].resource.sub(bulkResCost(n, tier)).max(0);
  if (tier > 0) gens[tier - 1].owned = gens[tier - 1].owned.sub(bulkPrevCost(state, dept, tier, n, mods)).max(0);
  gens[tier].owned = gens[tier].owned.add(n);
  gens[tier].bought = (gens[tier].bought ?? 0) + n.toNumber();
  notePeaks(state, out);
  return n;
}

