import { BALANCE } from '../content/balance';
import { RANKS, RANK_COUNT } from '../content/ranks';
import { resetRun } from './state';
import { collectAllInsights } from './production';
import { yearlyStockOptions } from '../content/advisors';
import type { GameState } from './types';

export const isTopRank = (rank: number) => rank >= RANK_COUNT - 1;

/** Rank title for a year in the corporation: Intern years 1–2 ... CEO from year 85, Reptilian Intern from 101 ... Reptilian CEO from 185. */
export function rankForYear(years: number): number {
  let rank = 0;
  BALANCE.rankStartYear.forEach((start, i) => {
    if (years >= start) rank = i;
  });
  return Math.min(rank, RANK_COUNT - 1);
}

/** Every review starts a new year; the title changes only when the new year reaches the next rank. */
export function canPromote(state: GameState): boolean {
  return state.reviewReady;
}

/**
 * Accept the review: a new year starts (departments, roles and VIS reset; CVs,
 * Insights, Stock Options and Endorsements are kept). A new rank title also
 * pays its promotion rewards.
 */
export function promote(state: GameState): boolean {
  if (!canPromote(state)) return false;
  state.stockOptions += yearlyStockOptions(state.years);
  state.years += 1;
  const next = rankForYear(state.years);
  if (next > state.rank) {
    const r = RANKS[next];
    state.insights += r.promoInsights;
    state.packs += r.promoPacks;
    state.stockOptions += r.promoStockOptions;
  }
  state.rank = Math.max(state.rank, next);
  state.life.promotions += 1;
  collectAllInsights(state);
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
  state.years = 1;
  state.life.highestRank = 0;
  state.life.careerVis = state.life.careerVis.mul(0);
  state.life.jobHops += 1;
  resetRun(state);
  return gain;
}
