import { BALANCE } from '../content/balance';
import type { DeptId } from '../content/departments';
import { D, type Decimal } from './decimal';
import type { Mods } from './modifiers';
import type { GameState } from './types';
import { visPerSec } from './vision';

/**
 * Visibility sinks.
 * - Personal Brand: a permanent level bought with VIS (kept across years), +5 % production per level.
 * - Campaigns: spend about half an hour of VIS income to double one department for 15 minutes.
 */

/** VIS the next Personal Brand level costs. */
export function brandCost(level: number): Decimal {
  return D(BALANCE.brandCostBase).mul(D(BALANCE.brandCostGrowth).pow(level));
}

/** Production multiplier from Personal Brand. */
export function brandMult(state: GameState): number {
  return 1 + BALANCE.brandBonusPerLevel * (state.brand ?? 0);
}

export function canBuyBrand(state: GameState): boolean {
  return state.vis.gte(brandCost(state.brand ?? 0));
}

export function buyBrand(state: GameState): boolean {
  if (!canBuyBrand(state)) return false;
  state.vis = state.vis.sub(brandCost(state.brand ?? 0));
  state.brand = (state.brand ?? 0) + 1;
  return true;
}

const campaignSource = (dept: DeptId) => `campaign:${dept}`;

/** VIS a campaign costs right now: campaignIncomeSec seconds of VIS income (at least campaignMinCost). */
export function campaignCost(state: GameState, mods: Mods): Decimal {
  return visPerSec(state, mods).mul(BALANCE.campaignIncomeSec).max(BALANCE.campaignMinCost).ceil();
}

/** Milliseconds left on a department's running campaign (0 if none). */
export function campaignLeft(state: GameState, dept: DeptId): number {
  const b = state.buffs.find((x) => x.source === campaignSource(dept) && state.time < x.until);
  return b ? b.until - state.time : 0;
}

export function canLaunchCampaign(state: GameState, dept: DeptId, mods: Mods): boolean {
  return campaignLeft(state, dept) <= 0 && state.vis.gte(campaignCost(state, mods));
}

/** Spends the VIS and starts the department's campaign (production x2 for 15 minutes). */
export function launchCampaign(state: GameState, dept: DeptId, mods: Mods): boolean {
  if (!canLaunchCampaign(state, dept, mods)) return false;
  state.vis = state.vis.sub(campaignCost(state, mods));
  const durationSec = BALANCE.campaignSec;
  state.buffs.push({ prodMult: BALANCE.campaignMult, dept, durationSec, source: campaignSource(dept), until: state.time + durationSec * 1000 });
  return true;
}
