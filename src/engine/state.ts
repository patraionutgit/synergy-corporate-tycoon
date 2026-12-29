import { BALANCE } from '../content/balance';
import { DEPARTMENTS, DEPT_IDS, TIER_COUNT, type DeptId } from '../content/departments';
import { D, ZERO } from './decimal';
import { createRng } from './rng';
import type { DeptState, GameState, RankStats } from './types';

export const SAVE_VERSION = 13;

const perDept = <T>(fn: (d: DeptId) => T): Record<DeptId, T> =>
  Object.fromEntries(DEPT_IDS.map((d) => [d, fn(d)])) as Record<DeptId, T>;

export function newDept(id: DeptId): DeptState {
  const start = BALANCE.startOwned[id] ?? 0;
  return {
    resource: ZERO,
    vision: 0,
    tiersOpen: 1,
    gens: Array.from({ length: TIER_COUNT }, (_, i) => ({ owned: D(i === 0 ? start : 0), progress: 0, peakExp: 0 })),
  };
}

export function newRankStats(): RankStats {
  return {
    produced: perDept(() => ZERO),
    taps: perDept(() => 0),
    visEarned: ZERO,
    bestVisRate: ZERO,
    packsOpened: 0,
    genUpgrades: 0,
    insightsEarned: 0,
    activeMs: 0,
    foldersOpened: 0,
  };
}

export function newGame(seed: number, wallNow: number): GameState {
  return {
    version: SAVE_VERSION,
    time: 0,
    lastWall: wallNow,
    rng: createRng(seed),
    vis: D(BALANCE.startVis),
    insights: 0,
    stockOptions: 10,
    endorsements: 0,
    packs: 0,
    rank: 0,
    years: 1,
    okrDone: [],
    okrClaimed: [],
    folders: {},
    reviewReady: false,
    okrBase: {},
    okrBaseDone: {},
    reviewSlots: [],
    depts: perDept(newDept),
    discovered: perDept(() => 0),
    advisors: {},
    shop: { ready: 1, since: wallNow, opened: 0 },
    cvs: {},
    cards: {},
    morale: 100,
    buffs: [],
    boostUntil: 0,
    buyWarnUntil: 0,
    tapBoostUntil: 0,
    mailAt: BALANCE.mailMaxGapSec * 1000,
    mailUntil: 0,
    stats: newRankStats(),
    life: {
      visEarned: ZERO,
      careerVis: ZERO,
      highestRank: 0,
      promotions: 0,
      jobHops: 0,
      taps: 0,
      rankStartTime: 0,
    },
    settings: { sound: true, haptics: true, notation: 'letters', reducedMotion: false, notifications: true },
    tutorialStep: 0,
    shopGiftAt: 0,
    createdWall: wallNow,
    attendance: { streak: 0, lastDay: 0 },
    brand: 0,
    flags: {},
  };
}

/** Resets departments, VIS and per-rank progress (used by promotion and job-hop). */
export function resetRun(state: GameState): void {
  state.vis = D(BALANCE.startVis);
  state.depts = perDept(newDept);
  state.okrDone = [];
  state.okrClaimed = [];
  state.folders = {};
  state.reviewReady = false;
  state.okrBase = {};
  state.okrBaseDone = {};
  state.reviewSlots = [];
  state.stats = newRankStats();
  state.buffs = state.buffs.filter((b) => b.source === 'mail'); // campaigns end with the year
  state.life.rankStartTime = state.time;
}

/**
 * Departments open in order during a year: Communications after 5M Coffee,
 * Controlling after 1B Emails, ... (amounts in departments.ts). The counters
 * reset with every promotion, so each new year starts with the Kitchen only.
 */
export function isDeptUnlocked(state: GameState, dept: DeptId): boolean {
  const u = DEPARTMENTS[dept].unlock;
  if (!u) return true;
  return isDeptUnlocked(state, u.after) && state.stats.produced[u.after].gte(u.amount);
}

/** Progress towards opening a locked department (null if it is open from the start). */
export function deptUnlockProgress(state: GameState, dept: DeptId): { after: DeptId; amount: number; have: number } | null {
  const u = DEPARTMENTS[dept].unlock;
  if (!u) return null;
  return { after: u.after, amount: u.amount, have: Math.min(u.amount, state.stats.produced[u.after].toNumber()) };
}

export { perDept };
