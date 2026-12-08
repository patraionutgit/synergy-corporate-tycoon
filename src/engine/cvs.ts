import { BALANCE } from '../content/balance';
import { CVS, CV_BY_ID, CV_DROP_WEIGHTS, CV_HEADHUNT_COST, CV_LEVEL_NEED, CV_MAX_LEVEL, CV_UNLOCK_YEAR, CV_UPGRADE_INSIGHTS, EPIC_KINDS, MANAGER_UPGRADE_INSIGHTS, type CvConfig, type CvKind } from '../content/cvs';
import { nextFloat, pick, weighted } from './rng';
import type { CvState, GameState } from './types';

export interface CvDraw {
  id: string;
  /** Card count of this CV after the draw. */
  cards: number;
  /** First time this CV was ever found. */
  isNew?: boolean;
}

export function cvState(state: GameState, id: string): CvState {
  return state.cvs[id] ?? { level: 1, cards: 0 };
}

/** Year in the corporation from which a CV can be found. */
export function cvUnlockYear(id: string): number {
  return CV_UNLOCK_YEAR[id] ?? 1;
}

export function isCvAvailable(state: GameState, id: string): boolean {
  return state.years >= cvUnlockYear(id);
}

/** CVs that can drop (or be headhunted) in your current year. */
export function droppableCvs(state: GameState, kind?: CvKind): CvConfig[] {
  return CVS.filter((c) => (kind === undefined || c.kind === kind) && isCvAvailable(state, c.id));
}

/** Real drop odds in % for your year: kinds with nothing to find are left out, the rest rescaled. */
export function cvDropRates(state: GameState): Record<CvKind, number> {
  const kinds = Object.keys(CV_DROP_WEIGHTS) as CvKind[];
  const live = kinds.filter((k) => droppableCvs(state, k).length > 0);
  const total = live.reduce((a, k) => a + CV_DROP_WEIGHTS[k], 0);
  return Object.fromEntries(kinds.map((k) => [k, live.includes(k) ? Math.round((CV_DROP_WEIGHTS[k] / total) * 1000) / 10 : 0])) as Record<CvKind, number>;
}

export function addCvCard(state: GameState, id: string, count = 1): CvDraw {
  const cur = cvState(state, id);
  const isNew = !isCvFound(state, id);
  state.cvs[id] = { level: cur.level, cards: cur.cards + count };
  return { id, cards: cur.cards + count, isNew };
}

/** Every card of a CV ever collected (spent on levels plus the ones waiting). */
export function cvCardsCollected(state: GameState, id: string): number {
  const cv = cvState(state, id);
  return CV_LEVEL_NEED.slice(0, cv.level - 1).reduce((a, n) => a + n, 0) + cv.cards;
}

/** Employee CVs with fewer cards than this are more likely to drop (within the employee odds). */
export const CV_EARLY_CARDS = 3;
export const CV_EARLY_WEIGHT = 3;

/** Draws one CV using the odds shown in the game (see cvDropRates). */
export function drawCv(state: GameState): CvDraw {
  const weights = Object.fromEntries(
    (Object.keys(CV_DROP_WEIGHTS) as CvKind[]).filter((k) => droppableCvs(state, k).length > 0).map((k) => [k, CV_DROP_WEIGHTS[k]]),
  ) as Record<CvKind, number>;
  const kind = weighted(state.rng, weights);
  const pool = droppableCvs(state, kind);
  // The first 3 cards of each employee CV come faster; the shown odds per kind stay the same.
  const cfg =
    kind === 'employee'
      ? pool[weightedIndex(state, pool.map((c) => (cvCardsCollected(state, c.id) < CV_EARLY_CARDS ? CV_EARLY_WEIGHT : 1)))]
      : pick(state.rng, pool);
  return addCvCard(state, cfg.id);
}

function weightedIndex(state: GameState, weights: number[]): number {
  const total = weights.reduce((a, w) => a + w, 0);
  let r = nextFloat(state.rng) * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return weights.length - 1;
}

/** Draws one manager or Vision manager CV (their own relative odds), or null if none can drop yet. */
export function drawSpecialCv(state: GameState): CvDraw | null {
  const kinds = (['manager', 'vision', 'luck', 'crit'] as CvKind[]).filter((k) => droppableCvs(state, k).length > 0);
  if (!kinds.length) return null;
  const kind = weighted(state.rng, Object.fromEntries(kinds.map((k) => [k, CV_DROP_WEIGHTS[k]])) as Record<CvKind, number>);
  return addCvCard(state, pick(state.rng, droppableCvs(state, kind)).id);
}

/**
 * Gold folder contents: normal draws, but at least one manager or Vision
 * manager CV once one can drop in your year (the last card makes sure of it).
 */
export function drawGoldCvs(state: GameState, count: number): CvDraw[] {
  const draws = drawCvs(state, count - 1);
  const hasSpecial = draws.some((d) => CV_BY_ID[d.id].kind !== 'employee');
  draws.push((!hasSpecial && drawSpecialCv(state)) || drawCv(state));
  return draws;
}

export function drawCvs(state: GameState, count: number): CvDraw[] {
  return Array.from({ length: count }, () => drawCv(state));
}

export function canOpenPack(state: GameState): boolean {
  return state.packs > 0 || state.stockOptions >= BALANCE.packStockOptionCost;
}

/** Opens a CV pack (free pack first, otherwise costs Stock Options). */
export function openPack(state: GameState): CvDraw[] | null {
  if (state.packs > 0) state.packs -= 1;
  else if (state.stockOptions >= BALANCE.packStockOptionCost) state.stockOptions -= BALANCE.packStockOptionCost;
  else return null;
  state.stats.packsOpened += 1;
  return drawCvs(state, BALANCE.packSize);
}

export function headhuntCost(id: string): number {
  return CV_HEADHUNT_COST[CV_BY_ID[id].kind];
}

/** Spends Insights for one card of a specific CV. */
export function headhunt(state: GameState, id: string): boolean {
  if (!CV_BY_ID[id] || !isCvAvailable(state, id) || state.insights < headhuntCost(id)) return false;
  state.insights -= headhuntCost(id);
  addCvCard(state, id);
  return true;
}

/** Cards needed for the next level, or null at max level. */
export function cvCardsNeeded(level: number): number | null {
  return level >= CV_MAX_LEVEL ? null : CV_LEVEL_NEED[level - 1];
}

/** Insights the next upgrade costs, or null at max level. */
/** Found = you have had at least one card of it (or levelled it). */
export function isCvFound(state: { cvs: Record<string, { level: number; cards: number }> }, id: string): boolean {
  const cv = state.cvs[id];
  return !!cv && (cv.cards > 0 || cv.level > 1);
}

export function cvUpgradeInsights(level: number, id?: string): number | null {
  if (level >= CV_MAX_LEVEL) return null;
  const epic = !!id && EPIC_KINDS.includes(CV_BY_ID[id]?.kind);
  return (epic ? MANAGER_UPGRADE_INSIGHTS : CV_UPGRADE_INSIGHTS)[level - 1];
}

/** Enough cards for the next level (Insights not checked). */
export function hasCvCards(state: GameState, id: string): boolean {
  const cv = cvState(state, id);
  const need = cvCardsNeeded(cv.level);
  return need !== null && cv.cards >= need;
}

export function canUpgradeCv(state: GameState, id: string): boolean {
  const cost = cvUpgradeInsights(cvState(state, id).level, id);
  return hasCvCards(state, id) && cost !== null && state.insights >= cost;
}

/** Spends the cards and the Insights and raises the CV level (doubles that output). */
export function upgradeCv(state: GameState, id: string): boolean {
  if (!canUpgradeCv(state, id)) return false;
  const cv = cvState(state, id);
  state.insights -= cvUpgradeInsights(cv.level, id) ?? 0;
  state.cvs[id] = { level: cv.level + 1, cards: cv.cards - (cvCardsNeeded(cv.level) ?? 0) };
  state.stats.genUpgrades += 1;
  return true;
}

export function upgradableCvCount(state: GameState): number {
  return CVS.filter((c) => canUpgradeCv(state, c.id)).length;
}
