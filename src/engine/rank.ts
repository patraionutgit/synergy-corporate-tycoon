import { BALANCE } from '../content/balance';
import { RANKS, RANK_COUNT } from '../content/ranks';
import { resetRun } from './state';
import type { GameState } from './types';

export const isTopRank = (rank: number) => rank >= RANK_COUNT - 1;

/** At the top rank the review still starts a new year (more years, richer folders), you just stay CEO. */
export function canPromote(state: GameState): boolean {
  return state.reviewReady;
}

/**
 * Accept promotion: departments, generators and VIS reset; coworkers, Insights,
 * Stock Options, Endorsements and generator upgrade levels are kept.
 */
export function promote(state: GameState): boolean {
  if (!canPromote(state)) return false;
  state.rank = Math.min(state.rank + 1, RANK_COUNT - 1);
  const r = RANKS[state.rank];
  state.insights += r.promoInsights;
  state.packs += r.promoPacks;
  state.stockOptions += r.promoStockOptions;
  state.life.promotions += 1;
  state.years += 1;
  state.life.highestRank = Math.max(state.life.highestRank, state.rank);
  resetRun(state);
  return true;
}

export function canJobHop(state: GameState): boolean {
  return state.rank >= BALANCE.jobHopMinRank;
}

/** Endorsements granted by quitting now: based on highest rank reached and VIS earned this career. */
export function jobHopEndorsements(state: GameState): number {
  if (!canJobHop(state)) return 0;
  const highest = Math.max(state.life.highestRank, state.rank);
  const fromRank = (highest - (BALANCE.jobHopMinRank - 1)) * BALANCE.endorsementsPerRankAbove;
  const vis = state.life.careerVis;
  const decades = vis.gt(0) ? Math.max(0, vis.log10() - BALANCE.endorsementsVisFloorExp) : 0;
  return Math.max(0, Math.floor(fromRank + decades * BALANCE.endorsementsPerVisDecade));
}

/** Quit & job-hop: resets everything including rank, grants Endorsements. */
export function jobHop(state: GameState): number {
  const gain = jobHopEndorsements(state);
  if (gain <= 0) return 0;
  state.endorsements += gain;
  state.rank = 0;
  state.life.highestRank = 0;
  state.life.careerVis = state.life.careerVis.mul(0);
  state.life.jobHops += 1;
  state.years += 1;
  resetRun(state);
  return gain;
}
