import { ACTIVE_OKR_SLOTS, OKRS, okrTarget, type OkrConfig } from '../content/okrs';
import { BALANCE } from '../content/balance';
import { DEPT_IDS } from '../content/departments';
import { addCard, drawCard, type PackCard } from './coworkers';
import type { GameEvent, GameState } from './types';

export function rankOkrs(rank: number): OkrConfig[] {
  return OKRS[Math.min(rank, OKRS.length - 1)];
}

/** First N unclaimed OKRs of the current rank. */
export function activeOkrs(state: GameState): OkrConfig[] {
  return rankOkrs(state.rank)
    .filter((o) => !state.okrClaimed.includes(o.id))
    .slice(0, ACTIVE_OKR_SLOTS);
}

/** Upcoming (not yet active, not claimed) OKRs. */
export function upcomingOkrs(state: GameState): OkrConfig[] {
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
  cards: PackCard[];
}

/**
 * Claims a completed active OKR by opening its letter: Insights, maybe Stock
 * Options, and coworker CVs (one, or a full pack for OKRs that reward one).
 */
export function claimOkr(state: GameState, id: string, out?: GameEvent[]): OkrLetter | null {
  const okr = activeOkrs(state).find((o) => o.id === id);
  if (!okr || !state.okrDone.includes(id)) return null;
  state.okrClaimed.push(id);
  state.insights += okr.reward.insights;
  state.stockOptions += okr.reward.stockOptions ?? 0;
  const count = BALANCE.letterCards + (okr.reward.packs ?? 0) * BALANCE.packSize;
  const cards: PackCard[] = [];
  for (let i = 0; i < count; i++) {
    const cardId = drawCard(state);
    cards.push({ id: cardId, isNew: addCard(state, cardId) });
  }
  const letter: OkrLetter = { okrId: id, insights: okr.reward.insights, stockOptions: okr.reward.stockOptions ?? 0, cards };
  if (rankOkrs(state.rank).every((o) => state.okrClaimed.includes(o.id))) {
    state.reviewReady = true;
    out?.push({ type: 'reviewReady' });
  }
  return letter;
}

export function claimableCount(state: GameState): number {
  return activeOkrs(state).filter((o) => state.okrDone.includes(o.id)).length;
}
