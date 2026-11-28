import { ACTIVE_OKR_SLOTS, OKRS, okrTarget, okrsRequired, type OkrConfig } from '../content/okrs';
import { BALANCE } from '../content/balance';
import { DEPT_IDS } from '../content/departments';
import { drawCvs, type CvDraw } from './cvs';
import type { GameEvent, GameState } from './types';

export function rankOkrs(rank: number): OkrConfig[] {
  return OKRS[Math.min(rank, OKRS.length - 1)];
}

/** OKRs claimed this rank and the number the promotion needs. */
export function okrCount(state: GameState): { claimed: number; required: number } {
  return { claimed: state.okrClaimed.length, required: okrsRequired(state.rank) };
}

/** First N unclaimed OKRs of the current rank (none once the review is ready). */
export function activeOkrs(state: GameState): OkrConfig[] {
  if (state.reviewReady) return [];
  return rankOkrs(state.rank)
    .filter((o) => !state.okrClaimed.includes(o.id))
    .slice(0, ACTIVE_OKR_SLOTS);
}

/** Upcoming (not yet active, not claimed) OKRs. */
export function upcomingOkrs(state: GameState): OkrConfig[] {
  if (state.reviewReady) return [];
  return rankOkrs(state.rank)
    .filter((o) => !state.okrClaimed.includes(o.id))
    .slice(ACTIVE_OKR_SLOTS);
}

/** Current progress value as a plain number (may be large; only used for ratios and display). */
export function okrProgress(state: GameState, okr: OkrConfig): number {
  const g = okr.goal;
  const s = state.stats;
  switch (g.type) {
    case 'produce':
      return s.produced[g.dept].toNumber();
    case 'own':
      return state.depts[g.dept].gens[g.tier - 1].owned.floor().toNumber();
    case 'taps':
      return g.dept ? s.taps[g.dept] : DEPT_IDS.reduce((a, d) => a + s.taps[d], 0);
    case 'earnVis':
      return s.visEarned.toNumber();
    case 'visRate':
      return s.bestVisRate.toNumber();
    case 'openPacks':
      return s.packsOpened;
    case 'genUpgrades':
      return s.genUpgrades;
    case 'events':
      return s.events;
  }
}

export function okrRatio(state: GameState, okr: OkrConfig): number {
  if (state.okrDone.includes(okr.id)) return 1;
  return Math.max(0, Math.min(1, okrProgress(state, okr) / okrTarget(okr.goal)));
}

/** Latches newly completed OKRs. Every OKR of the rank tracks progress, active or not. */
export function checkOkrs(state: GameState, out?: GameEvent[]): void {
  for (const okr of rankOkrs(state.rank)) {
    if (state.okrDone.includes(okr.id)) continue;
    if (okrProgress(state, okr) >= okrTarget(okr.goal)) {
      state.okrDone.push(okr.id);
      out?.push({ type: 'okrDone', id: okr.id });
    }
  }
}

export interface OkrLetter {
  okrId: string;
  insights: number;
  stockOptions: number;
  cvs: CvDraw[];
}

/**
 * Claims a completed active OKR by opening its letter: Insights, maybe Stock
 * Options, and CV cards (a few, plus a full pack for OKRs that reward one).
 */
export function claimOkr(state: GameState, id: string, out?: GameEvent[]): OkrLetter | null {
  const okr = activeOkrs(state).find((o) => o.id === id);
  if (!okr || !state.okrDone.includes(id)) return null;
  state.okrClaimed.push(id);
  state.insights += okr.reward.insights;
  state.stockOptions += okr.reward.stockOptions ?? 0;
  const count = BALANCE.letterCards + (okr.reward.packs ?? 0) * BALANCE.packSize;
  const letter: OkrLetter = { okrId: id, insights: okr.reward.insights, stockOptions: okr.reward.stockOptions ?? 0, cvs: drawCvs(state, count) };
  if (state.okrClaimed.length >= okrsRequired(state.rank)) {
    state.reviewReady = true;
    out?.push({ type: 'reviewReady' });
  }
  return letter;
}

export function claimableCount(state: GameState): number {
  return activeOkrs(state).filter((o) => state.okrDone.includes(o.id)).length;
}
