import { BALANCE } from '../content/balance';
import { DEPT_IDS, type DeptId } from '../content/departments';
import { VISION, cvId } from '../content/cvs';
import { D, Decimal, ZERO } from './decimal';
import type { Mods } from './modifiers';
import { visionAdvisorMult } from './advisors';
import { isDeptUnlocked } from './state';
import type { GameState } from './types';

/**
 * Vision: VIS is earned every second. You always get visBasePerSec; every
 * category (Coffee, Emails, ...) adds more through Vision upgrades bought with
 * its own work stock. Level L of a category adds 2^(L-1) VIS/sec (1, 2, 4, 8...).
 */
export function visionContribution(level: number): number {
  return level <= 0 ? 0 : Math.pow(2, level - 1);
}

/** Vision manager CV of a category: ×2^(level − 1) on that category's Vision. */
export function visionMult(state: GameState, dept: DeptId): number {
  return Math.pow(2, (state.cvs[cvId(dept, VISION)]?.level ?? 1) - 1);
}

/** Raw VIS per second (before rank and boosts) a category adds through Vision. */
export function deptVisionRaw(state: GameState, dept: DeptId): number {
  return visionContribution(state.depts[dept].vision) * visionMult(state, dept);
}

function rawVisPerSec(state: GameState): number {
  let perSec = BALANCE.visBasePerSec;
  for (const d of DEPT_IDS) perSec += deptVisionRaw(state, d);
  return perSec;
}

/**
 * Work needed for the next Vision upgrade of a category at `level`:
 * 100, 1K, 100K, 1M, 100M, 1B, 100B, 1T, 100T, 1aa, 100aa, ...
 */
export function visionCost(level: number): Decimal {
  const exp = 2 + 3 * Math.floor(level / 2) + (level % 2);
  return D(10).pow(exp);
}

/** VIS per second: (base + Vision of every category) × rank multiplier × buffs × Coffee Break. */
export function visPerSec(state: GameState, mods: Mods): Decimal {
  const perSec = rawVisPerSec(state);
  const boost = state.time < state.boostUntil ? BALANCE.boostMult : 1;
  return D(perSec).mul(mods.visGlobal * boost * visionAdvisorMult(state));
}

/** VIS per second contributed by one category (after multipliers), for the Vision screen. */
export function deptVisionPerSec(state: GameState, dept: DeptId, mods: Mods): Decimal {
  const total = visPerSec(state, mods);
  const raw = rawVisPerSec(state);
  if (raw <= 0) return ZERO;
  return total.mul(deptVisionRaw(state, dept) / raw);
}

export function canUpgradeVision(state: GameState, dept: DeptId): boolean {
  return isDeptUnlocked(state, dept) && state.depts[dept].resource.gte(visionCost(state.depts[dept].vision));
}

/** Spends the category's work stock to raise its Vision level. */
export function upgradeVision(state: GameState, dept: DeptId): boolean {
  if (!canUpgradeVision(state, dept)) return false;
  const ds = state.depts[dept];
  ds.resource = ds.resource.sub(visionCost(ds.vision)).max(0);
  ds.vision += 1;
  return true;
}
