import { BALANCE } from '../content/balance';
import { DEPARTMENTS, DEPT_IDS, type DeptId } from '../content/departments';
import { D, Decimal, ZERO } from './decimal';
import type { Mods } from './modifiers';
import { tierRatePerSec } from './production';
import { isDeptUnlocked } from './state';
import type { GameEvent, GameState } from './types';

/** VIS = floor(k_dept × stock^0.6 × rankMultiplier × buffs). rankMultiplier is inside mods.vis. */
export function presentValue(stock: Decimal, dept: DeptId, mods: Mods): Decimal {
  if (stock.lte(0)) return ZERO;
  return stock.pow(BALANCE.presentExponent).mul(DEPARTMENTS[dept].presentK * mods.vis[dept]).floor();
}

export function presentGain(state: GameState, dept: DeptId, mods: Mods): Decimal {
  return presentValue(state.depts[dept].resource, dept, mods);
}

export function presentCooldownSec(dept: DeptId, mods: Mods): number {
  return BALANCE.presentCooldownSec * mods.presentCooldown[dept];
}

export function canPresent(state: GameState, dept: DeptId): boolean {
  const ds = state.depts[dept];
  return isDeptUnlocked(state, dept) && ds.presentCooldown <= 0 && ds.resource.gt(0);
}

export function addVis(state: GameState, amount: Decimal): void {
  state.vis = state.vis.add(amount);
  state.stats.visEarned = state.stats.visEarned.add(amount);
  state.life.visEarned = state.life.visEarned.add(amount);
  state.life.careerVis = state.life.careerVis.add(amount);
}

/** Converts the department's whole stock into Visibility. */
export function present(
  state: GameState,
  dept: DeptId,
  mods: Mods,
  out?: GameEvent[],
  auto = false,
  ignoreCooldown = false,
): Decimal {
  const ds = state.depts[dept];
  if (!isDeptUnlocked(state, dept) || ds.resource.lte(0)) return ZERO;
  if (!ignoreCooldown && ds.presentCooldown > 0) return ZERO;
  const gain = presentGain(state, dept, mods);
  ds.resource = ZERO;
  ds.presentCooldown = presentCooldownSec(dept, mods);
  addVis(state, gain);
  state.stats.presents[dept] += 1;
  state.life.presents += 1;
  if (gain.gt(state.stats.bestPresent)) state.stats.bestPresent = gain;
  out?.push({ type: 'present', dept, vis: gain, auto });
  return gain;
}

/** Executive Assistant interval at the current rank. */
export function assistantIntervalSec(rank: number): number {
  const steps = Math.max(0, rank - BALANCE.assistantUnlockRank);
  return Math.max(
    BALANCE.assistantMinIntervalSec,
    BALANCE.assistantBaseIntervalSec * Math.pow(BALANCE.assistantIntervalPerRank, steps),
  );
}

export function assistantActive(state: GameState): boolean {
  return state.settings.assistant && state.rank >= BALANCE.assistantUnlockRank;
}

/**
 * Estimated steady-state VIS per second if every department presented every
 * cooldown. Used for event lump sums and the offline summary.
 */
export function estimateVisPerSec(state: GameState, mods: Mods): Decimal {
  let total = ZERO;
  for (const dept of DEPT_IDS) {
    if (!isDeptUnlocked(state, dept)) continue;
    const cd = presentCooldownSec(dept, mods);
    const stock = tierRatePerSec(state, dept, 0, mods).mul(cd);
    total = total.add(presentValue(stock, dept, mods).div(cd));
  }
  return D(total);
}
