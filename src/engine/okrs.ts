import { ACTIVE_OKR_SLOTS, OKRS, okrTarget, okrsRequired, type OkrConfig } from '../content/okrs';
import { FOLDER_CVS, FOLDER_INSIGHTS, folderInsightScale, kpiStep, type FolderKind } from '../content/folders';
import { DEPT_IDS } from '../content/departments';
import { drawCvs, drawGoldCvs, type CvDraw } from './cvs';
import { nextFloat, nextInt } from './rng';
import type { GameEvent, GameState } from './types';

export function rankOkrs(rank: number): OkrConfig[] {
  return OKRS[Math.min(rank, OKRS.length - 1)];
}

/** OKRs claimed this rank and the number the promotion needs. */
export function okrCount(state: GameState): { claimed: number; required: number } {
  return { claimed: state.okrClaimed.length, required: okrsRequired(state.rank, state.years) };
}

/**
 * Folder of a met KPI. Decided the moment an active KPI is met, so the tile can
 * show a normal or a gold folder. Exactly kpiStep().gold of the year's required
 * KPIs get a gold one, at random positions.
 */
function assignFolder(state: GameState, id: string): FolderKind {
  const required = okrsRequired(state.rank, state.years);
  const given = Object.values(state.folders);
  const goldLeft = Math.max(0, kpiStep(state.years).gold - given.filter((k) => k === 'gold').length);
  const slotsLeft = Math.max(1, required - given.length);
  const kind: FolderKind = nextFloat(state.rng) < goldLeft / slotsLeft ? 'gold' : 'normal';
  state.folders[id] = kind;
  return kind;
}

export function folderOf(state: GameState, id: string): FolderKind | undefined {
  return state.folders[id];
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
  for (const okr of activeOkrs(state)) if (state.okrDone.includes(okr.id) && !state.folders[okr.id]) assignFolder(state, okr.id);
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
  folder: FolderKind;
  insights: number;
  stockOptions: number;
  cvs: CvDraw[];
}

/** Claims a met active KPI by opening its folder: Insights and CV cards (more in gold folders). */
export function claimOkr(state: GameState, id: string, out?: GameEvent[]): OkrLetter | null {
  const okr = activeOkrs(state).find((o) => o.id === id);
  if (!okr || !state.okrDone.includes(id)) return null;
  const folder = state.folders[id] ?? assignFolder(state, id);
  state.okrClaimed.push(id);
  const [lo, hi] = FOLDER_INSIGHTS[folder];
  const insights = Math.round(nextInt(state.rng, lo, hi) * folderInsightScale(state.years));
  state.insights += insights;
  const letter: OkrLetter = { okrId: id, folder, insights, stockOptions: 0, cvs: folder === 'gold' ? drawGoldCvs(state, FOLDER_CVS.gold) : drawCvs(state, FOLDER_CVS.normal) };
  if (state.okrClaimed.length >= okrsRequired(state.rank, state.years)) {
    state.reviewReady = true;
    out?.push({ type: 'reviewReady' });
  }
  return letter;
}

export function claimableCount(state: GameState): number {
  return activeOkrs(state).filter((o) => state.okrDone.includes(o.id)).length;
}
