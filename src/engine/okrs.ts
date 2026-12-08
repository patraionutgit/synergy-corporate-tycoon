import { ACTIVE_OKR_SLOTS, okrTarget, okrsRequired, yearKpis, type OkrConfig } from '../content/okrs';
import { FOLDER_CVS, FOLDER_INSIGHTS, folderInsightScale, kpiStep, type FolderKind } from '../content/folders';
import { DEPT_IDS } from '../content/departments';
import { drawCvs, drawGoldCvs, type CvDraw } from './cvs';
import { D, type Decimal } from './decimal';
import { nextInt } from './rng';
import type { GameEvent, GameState } from './types';

/** This year's KPI list. */
export function rankOkrs(state: GameState): OkrConfig[] {
  return yearKpis(state.years);
}

/** OKRs claimed this rank and the number the promotion needs. */
export function okrCount(state: GameState): { claimed: number; required: number } {
  return { claimed: state.okrClaimed.length, required: okrsRequired(state.years) };
}

/**
 * Which of a year's KPIs pay a gold folder. Fixed in advance (a shuffle seeded by
 * the year), so the KPI pop-up can say exactly which folder a KPI pays.
 * kpiStep().gold of the first okrsRequired() KPIs are gold.
 */
export function plannedGoldKpis(years: number): Set<string> {
  const ids = yearKpis(years).slice(0, okrsRequired(years)).map((o) => o.id);
  let seed = (years * 2654435761) >>> 0;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let x = seed;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return new Set(ids.slice(0, kpiStep(years).gold));
}

/** The folder a KPI pays: the one it already got, else the planned one (never more golds than the year allows). */
export function kpiFolder(state: GameState, id: string): FolderKind {
  const given = state.folders[id];
  if (given) return given;
  if (!plannedGoldKpis(state.years).has(id)) return 'normal';
  const goldGiven = Object.values(state.folders).filter((k) => k === 'gold').length;
  return goldGiven < kpiStep(state.years).gold ? 'gold' : 'normal';
}

/** Gold folders of this year not yet earned. */
export function goldFoldersLeft(state: GameState): number {
  return Math.max(0, kpiStep(state.years).gold - Object.values(state.folders).filter((k) => k === 'gold').length);
}

function assignFolder(state: GameState, id: string): FolderKind {
  const kind = kpiFolder(state, id);
  state.folders[id] = kind;
  return kind;
}

export function folderOf(state: GameState, id: string): FolderKind | undefined {
  return state.folders[id];
}

/**
 * First N unclaimed OKRs of the current rank. Once the review is ready no new
 * ones come in, but the ones still open then can be finished before promoting.
 */
export function activeOkrs(state: GameState): OkrConfig[] {
  if (state.reviewReady) return rankOkrs(state).filter((o) => (state.reviewSlots ?? []).includes(o.id) && !state.okrClaimed.includes(o.id));
  return rankOkrs(state)
    .filter((o) => !state.okrClaimed.includes(o.id))
    .slice(0, ACTIVE_OKR_SLOTS);
}

/** Quest KPIs count only what happens after they appear on screen. */
const QUEST_TYPES = new Set(['genUpgrades', 'earnInsights', 'openFolders']);
export const isQuestOkr = (okr: OkrConfig) => QUEST_TYPES.has(okr.goal.type);

function questRaw(state: GameState, okr: OkrConfig): number {
  const s = state.stats;
  if (okr.goal.type === 'genUpgrades') return s.genUpgrades;
  if (okr.goal.type === 'earnInsights') return s.insightsEarned ?? 0;
  return s.foldersOpened ?? 0;
}

/** Upcoming (not yet active, not claimed) OKRs. */
export function upcomingOkrs(state: GameState): OkrConfig[] {
  if (state.reviewReady) return [];
  return rankOkrs(state)
    .filter((o) => !state.okrClaimed.includes(o.id))
    .slice(ACTIVE_OKR_SLOTS);
}

/** Current progress value (a Decimal: produced work goes far past what a JS number holds). */
export function okrProgress(state: GameState, okr: OkrConfig): Decimal {
  return D(okrProgressRaw(state, okr));
}

function okrProgressRaw(state: GameState, okr: OkrConfig): Decimal | number {
  if (isQuestOkr(okr)) {
    const base = state.okrBase?.[okr.id];
    return base === undefined ? 0 : Math.max(0, questRaw(state, okr) - base);
  }
  const g = okr.goal;
  const s = state.stats;
  switch (g.type) {
    case 'produce':
      return s.produced[g.dept];
    case 'own':
      return state.depts[g.dept].gens[g.tier - 1].owned.floor();
    case 'taps':
      return g.dept ? s.taps[g.dept] : DEPT_IDS.reduce((a, d) => a + s.taps[d], 0);
    case 'earnVis':
      return s.visEarned;
    case 'visRate':
      return s.bestVisRate;
    case 'openPacks':
      return s.packsOpened;
    case 'genUpgrades':
      return s.genUpgrades;
    case 'earnInsights':
      return s.insightsEarned ?? 0;
    case 'openFolders':
      return s.foldersOpened ?? 0;
    case 'events':
      return s.events;
  }
}

export function okrRatio(state: GameState, okr: OkrConfig): number {
  if (state.okrDone.includes(okr.id)) return 1;
  return Math.max(0, Math.min(1, okrProgress(state, okr).div(okrTarget(okr.goal)).toNumber()));
}

/** Latches newly completed OKRs. Every OKR of the rank tracks progress, active or not. */
export function checkOkrs(state: GameState, out?: GameEvent[]): void {
  state.okrBase ??= {};
  for (const okr of activeOkrs(state)) {
    if (state.okrDone.includes(okr.id) && !state.folders[okr.id]) assignFolder(state, okr.id);
    // A quest starts counting the moment it appears.
    if (isQuestOkr(okr) && state.okrBase[okr.id] === undefined) {
      state.okrBase[okr.id] = questRaw(state, okr);
      (state.okrBaseDone ??= {})[okr.id] = state.okrDone.length;
    }
  }
  for (const okr of rankOkrs(state)) {
    if (state.okrDone.includes(okr.id)) continue;
    if (isQuestOkr(okr) && state.okrBase[okr.id] === undefined) continue;
    if (okrProgress(state, okr).gte(okrTarget(okr.goal))) {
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
  const open = activeOkrs(state);
  const okr = open.find((o) => o.id === id);
  if (!okr || !state.okrDone.includes(id)) return null;
  const folder = state.folders[id] ?? assignFolder(state, id);
  state.okrClaimed.push(id);
  const [lo, hi] = FOLDER_INSIGHTS[folder];
  const insights = Math.round(nextInt(state.rng, lo, hi) * folderInsightScale(state.years));
  state.insights += insights;
  state.stats.insightsEarned = (state.stats.insightsEarned ?? 0) + insights;
  state.stats.foldersOpened = (state.stats.foldersOpened ?? 0) + 1;
  // A folder earned before a quest appeared doesn't count for that quest.
  const doneAt = state.okrDone.indexOf(id);
  for (const q of open) {
    const seen = state.okrBaseDone?.[q.id];
    if (q.id === id || state.okrBase[q.id] === undefined || seen === undefined || doneAt >= seen) continue;
    if (q.goal.type === 'openFolders') state.okrBase[q.id] += 1;
    else if (q.goal.type === 'earnInsights') state.okrBase[q.id] += insights;
  }
  const letter: OkrLetter = { okrId: id, folder, insights, stockOptions: 0, cvs: folder === 'gold' ? drawGoldCvs(state, FOLDER_CVS.gold) : drawCvs(state, FOLDER_CVS.normal) };
  if (!state.reviewReady && state.okrClaimed.length >= okrsRequired(state.years)) {
    state.reviewReady = true;
    // The KPIs still open stay to be finished; no new ones until you promote.
    state.reviewSlots = open.filter((o) => o.id !== id).map((o) => o.id);
    out?.push({ type: 'reviewReady' });
  }
  return letter;
}

export function claimableCount(state: GameState): number {
  return activeOkrs(state).filter((o) => state.okrDone.includes(o.id)).length;
}
