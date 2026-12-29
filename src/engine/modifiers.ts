import { BALANCE } from '../content/balance';
import { COWORKER_BY_ID, type CardEffect } from '../content/coworkers';
import { DEPT_IDS, type DeptId } from '../content/departments';
import { perDept } from './state';
import { collectionBonus } from './collections';
import type { CardState, GameState } from './types';

export interface Mods {
  prod: Record<DeptId, number>;
  speed: Record<DeptId, number>;
  vis: Record<DeptId, number>;
  cost: Record<DeptId, number>;
  /** Multiplier on all VIS per second: rank multiplier × timed buffs. */
  visGlobal: number;
  offlineMult: number;
  offlineCapHours: number;
  moraleDrain: number;
  eventReward: number;
  autoCancelMeetings: boolean;
  /** Departments currently on overtime (Python Intern). */
  overtime: Record<DeptId, boolean>;
}

/** Coworker card bonuses are switched off until they get a new role. */
export const COWORKERS_ENABLED = false;

/** Another Coffee Break ad can be watched once less than 10 h are left. */
export function canWatchBoostAd(state: GameState): boolean {
  return Math.max(0, state.boostUntil - state.time) < BALANCE.boostAdBelowSec * 1000;
}

/** Time until another Coffee Break ad can be watched (0 = now). */
export function boostAdWaitMs(state: GameState): number {
  return Math.max(0, state.boostUntil - state.time - BALANCE.boostAdBelowSec * 1000);
}

/** Coffee Break an ad adds now: 4 h, or less so the total stays at 12 h (8:03 left adds 3:57). */
export function boostAdGainMs(state: GameState): number {
  const left = Math.max(0, state.boostUntil - state.time);
  return Math.max(0, Math.min(BALANCE.boostDurationSec * 1000, BALANCE.boostMaxSec * 1000 - left));
}

export function cardScale(level: number): number {
  return 1 + BALANCE.cardLevelScale * Math.max(0, level - 1);
}

/** Effective percentage of an effect at a level (debuffs do not scale). */
export function scaledPct(pct: number, level: number): number {
  return pct > 0 ? pct * cardScale(level) : pct;
}

export function isCardActive(id: string, card: CardState | undefined, time: number): boolean {
  if (!card || card.level < 1) return false;
  const cfg = COWORKER_BY_ID[id];
  if (!cfg) return false;
  if (card.awayUntil !== undefined && time < card.awayUntil && !(card.activeUntil !== undefined && time < card.activeUntil)) {
    return false; // left for a competitor
  }
  const cannotBench = cfg.effects.some((e) => e.stat === 'cannotBench');
  return cannotBench || !card.benched;
}

/** VIS multiplier for your years in the corporation: yearMultBase^(years − 1). */
export function yearMultiplier(years: number): number {
  return Math.pow(BALANCE.yearMultBase, Math.max(0, years - 1));
}

function apply(map: Record<DeptId, number>, target: DeptId | 'all', factor: number) {
  if (target === 'all') for (const d of DEPT_IDS) map[d] *= factor;
  else map[target] *= factor;
}

function applyEffect(m: Mods, e: CardEffect, level: number, card: CardState, time: number) {
  switch (e.stat) {
    case 'prod':
      apply(m.prod, e.target, Math.max(0, 1 + scaledPct(e.pct, level) / 100));
      break;
    case 'speed':
      apply(m.speed, e.target, Math.max(0.1, 1 + scaledPct(e.pct, level) / 100));
      break;
    case 'vis':
      apply(m.vis, e.target, Math.max(0, 1 + scaledPct(e.pct, level) / 100));
      break;
    case 'cost': {
      // Discounts get stronger with levels but never exceed 75% in total.
      const pct = e.pct < 0 ? e.pct * cardScale(level) : e.pct;
      apply(m.cost, e.target, 1 + pct / 100);
      break;
    }
    case 'offline':
      m.offlineMult *= 1 + scaledPct(e.pct, level) / 100;
      break;
    case 'offlineCap':
      m.offlineCapHours += e.hours * cardScale(level);
      break;
    case 'morale':
      m.moraleDrain *= Math.max(0, 1 + (e.pct < 0 ? Math.max(-100, e.pct * cardScale(level)) : e.pct) / 100);
      break;
    case 'eventReward':
      m.eventReward *= 1 + scaledPct(e.pct, level) / 100;
      break;
    case 'autoCancelMeetings':
      m.autoCancelMeetings = true;
      break;
    case 'automate':
      if (card.activeUntil !== undefined && time < card.activeUntil) {
        m.overtime[e.dept] = true;
        m.speed[e.dept] *= e.speedMult;
      }
      break;
    case 'cannotBench':
      break;
  }
}

/** Collects every multiplier that applies right now. Cheap; called once per tick. */
export function computeMods(state: GameState, opts: { coworkers?: boolean } = {}): Mods {
  const m: Mods = {
    prod: perDept(() => 1),
    speed: perDept(() => 1),
    vis: perDept(() => 1),
    cost: perDept(() => 1),
    visGlobal: 1,
    offlineMult: 1,
    offlineCapHours: BALANCE.offlineCapHours,
    moraleDrain: 1,
    eventReward: 1,
    autoCancelMeetings: false,
    overtime: perDept(() => false),
  };

  // Coworker bonuses are parked (CV cards replaced coworkers); flip this to bring them back.
  for (const [id, card] of (opts.coworkers ?? COWORKERS_ENABLED) ? Object.entries(state.cards) : []) {
    if (!isCardActive(id, card, state.time)) continue;
    for (const e of COWORKER_BY_ID[id].effects) applyEffect(m, e, card.level, card, state.time);
  }

  for (const d of DEPT_IDS) m.cost[d] = Math.max(0.25, m.cost[d]);

  // Global production multipliers.
  let global = 1 + (BALANCE.endorsementPct / 100) * state.endorsements;
  if (state.morale < BALANCE.moraleLowThreshold) global *= BALANCE.moraleLowPenalty;
  if (state.time < state.boostUntil) global *= BALANCE.boostMult;
  for (const d of DEPT_IDS) m.prod[d] *= global;

  // Timed buffs (email bonus, campaigns).
  for (const b of state.buffs) {
    if (state.time >= b.until) continue;
    // prodMult can target one department; visMult always applies to all of them.
    if (b.prodMult) apply(m.prod, b.dept ?? 'all', b.prodMult);
    if (b.visMult) {
      apply(m.vis, 'all', b.visMult);
      m.visGlobal *= b.visMult;
    }
  }

  // CV collections: a permanent bonus per department.
  for (const d of DEPT_IDS) m.prod[d] *= 1 + collectionBonus(state, d);

  // Personal Brand (bought with VIS, kept across years): +5 % production per level.
  const brand = 1 + BALANCE.brandBonusPerLevel * (state.brand ?? 0);
  for (const d of DEPT_IDS) m.prod[d] *= brand;

  const rm = yearMultiplier(state.years);
  for (const d of DEPT_IDS) m.vis[d] *= rm;
  m.visGlobal *= rm;
  return m;
}
