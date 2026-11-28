import { BALANCE } from '../content/balance';
import { CVS, CV_BY_ID, CV_DROP_RATES, CV_HEADHUNT_COST, CV_LEVEL_NEED, CV_MAX_LEVEL, type CvConfig, type CvKind } from '../content/cvs';
import { DEPARTMENTS } from '../content/departments';
import { pick, weighted } from './rng';
import { isDeptUnlocked } from './state';
import type { CvState, GameState } from './types';

export interface CvDraw {
  id: string;
  /** Card count of this CV after the draw. */
  cards: number;
}

export function cvState(state: GameState, id: string): CvState {
  return state.cvs[id] ?? { level: 1, cards: 0 };
}

/** CVs that can drop right now: unlocked departments, tiers you are allowed to hire. */
export function droppableCvs(state: GameState, kind: CvKind): CvConfig[] {
  return CVS.filter(
    (c) =>
      c.kind === kind &&
      isDeptUnlocked(state, c.dept) &&
      (c.tier === undefined || state.rank >= DEPARTMENTS[c.dept].tiers[c.tier].unlockRank),
  );
}

export function addCvCard(state: GameState, id: string, count = 1): CvDraw {
  const cur = cvState(state, id);
  state.cvs[id] = { level: cur.level, cards: cur.cards + count };
  return { id, cards: cur.cards + count };
}

/** Draws one CV using the published odds (employee 85 %, manager 15 %). */
export function drawCv(state: GameState): CvDraw {
  const kind = weighted(state.rng, CV_DROP_RATES);
  const pool = droppableCvs(state, kind);
  const cfg = pick(state.rng, pool.length ? pool : droppableCvs(state, 'employee'));
  return addCvCard(state, cfg.id);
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
  if (!CV_BY_ID[id] || state.insights < headhuntCost(id)) return false;
  state.insights -= headhuntCost(id);
  addCvCard(state, id);
  return true;
}

/** Cards needed for the next level, or null at max level. */
export function cvCardsNeeded(level: number): number | null {
  return level >= CV_MAX_LEVEL ? null : CV_LEVEL_NEED[level - 1];
}

export function canUpgradeCv(state: GameState, id: string): boolean {
  const cv = cvState(state, id);
  const need = cvCardsNeeded(cv.level);
  return need !== null && cv.cards >= need;
}

/** Spends the cards and raises the CV level (doubles that output). */
export function upgradeCv(state: GameState, id: string): boolean {
  if (!canUpgradeCv(state, id)) return false;
  const cv = cvState(state, id);
  state.cvs[id] = { level: cv.level + 1, cards: cv.cards - (cvCardsNeeded(cv.level) ?? 0) };
  state.stats.genUpgrades += 1;
  return true;
}

export function upgradableCvCount(state: GameState): number {
  return CVS.filter((c) => canUpgradeCv(state, c.id)).length;
}
