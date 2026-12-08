import {
  ADVISOR_CARD_COST,
  ADVISOR_CARD_GROWTH,
  ADVISOR_IDS,
  ADVISOR_LEVEL_NEED,
  ADVISOR_LUCK,
  ADVISOR_MAX_LEVEL,
  CRIT_MULT,
  INSIGHT_PACKS,
  LUCK_MANAGER,
  MAX_LUCK,
  SHOP_FOLDER_CAP,
  SHOP_FOLDER_HOURS,
  SHOP_GOLD_EVERY,
  SHOP_RED_EVERY,
  advisorMult,
  insightPackAmount,
  type AdvisorId,
} from '../content/advisors';
import { cvId, CRIT, LUCK } from '../content/cvs';
import type { DeptId } from '../content/departments';
import { FOLDER_CVS, FOLDER_INSIGHTS, folderInsightScale } from '../content/folders';
import { drawCvs, drawGoldCvs, type CvDraw } from './cvs';
import { nextInt, pick } from './rng';
import type { GameState } from './types';

export interface AdvisorState {
  /** 0 = not owned yet; the first card makes it level 1. */
  level: number;
  /** Cards collected towards the next level. */
  cards: number;
  /** Cards bought with Stock Options (drives the price). */
  bought?: number;
}

export function advisorState(state: GameState, id: AdvisorId): AdvisorState {
  return state.advisors[id] ?? { level: 0, cards: 0 };
}

/** Adds Advisor cards: the first one makes the Advisor level 1, the rest count towards the next level. */
export function addAdvisorCard(state: GameState, id: AdvisorId, count = 1): void {
  const a = { ...advisorState(state, id) };
  for (let i = 0; i < count; i++) {
    if (a.level === 0) a.level = 1;
    else a.cards += 1;
  }
  state.advisors[id] = a;
}

export function advisorCardsNeeded(level: number): number | null {
  return level <= 0 || level >= ADVISOR_MAX_LEVEL ? null : ADVISOR_LEVEL_NEED[level - 1];
}

/** Price of the next card of an Advisor: ×1.5 for every card of it already bought. */
export function advisorCardCost(state: GameState, id: AdvisorId): number {
  return Math.round(ADVISOR_CARD_COST * ADVISOR_CARD_GROWTH ** (advisorState(state, id).bought ?? 0));
}

export function canBuyAdvisorCard(state: GameState, id: AdvisorId): boolean {
  return state.stockOptions >= advisorCardCost(state, id);
}

/** Buys one card of a chosen Advisor with Stock Options. */
export function buyAdvisorCard(state: GameState, id: AdvisorId): boolean {
  if (!canBuyAdvisorCard(state, id)) return false;
  state.stockOptions -= advisorCardCost(state, id);
  addAdvisorCard(state, id);
  const a = advisorState(state, id);
  state.advisors[id] = { ...a, bought: (a.bought ?? 0) + 1 };
  return true;
}

export function canUpgradeAdvisor(state: GameState, id: AdvisorId): boolean {
  const a = advisorState(state, id);
  const need = advisorCardsNeeded(a.level);
  return need !== null && a.cards >= need;
}

export function upgradeAdvisor(state: GameState, id: AdvisorId): boolean {
  if (!canUpgradeAdvisor(state, id)) return false;
  const a = advisorState(state, id);
  state.advisors[id] = { ...a, level: a.level + 1, cards: a.cards - (advisorCardsNeeded(a.level) ?? 0) };
  return true;
}

/** Vision Advisor multiplier on all VIS per second. */
export const visionAdvisorMult = (state: GameState) => advisorMult(advisorState(state, 'vision').level);
/** Production Advisor multiplier on every role's output. */
export const productionAdvisorMult = (state: GameState) => advisorMult(advisorState(state, 'production').level);

/** Luck of a department: Luck Advisor + that department's Luck Manager CV. */
export function deptLuck(state: GameState, dept: DeptId): number {
  const advisor = ADVISOR_LUCK[advisorState(state, 'luck').level] ?? 0;
  const cv = state.cvs[cvId(dept, LUCK)];
  const manager = cv && (cv.cards > 0 || cv.level > 1) ? (LUCK_MANAGER[Math.min(cv.level, LUCK_MANAGER.length) - 1] ?? 0) : 0;
  return Math.min(MAX_LUCK, advisor + manager);
}

/**
 * Size of a department's critical strike: x3, times 2^L once its Crisis Manager
 * CV is found (level 1 x6, level 2 x12 ... level 11 x6,144).
 */
export function deptCritMult(state: GameState, dept: DeptId): number {
  const cv = state.cvs[cvId(dept, CRIT)];
  return cv && (cv.cards > 0 || cv.level > 1) ? CRIT_MULT * Math.pow(2, cv.level) : CRIT_MULT;
}

// ── Free shop folders ────────────────────────────────────────────────

const FOLDER_MS = SHOP_FOLDER_HOURS * 3600_000;

/** Adds the free folders earned since the last check (wall clock), up to the cap. */
export function syncShopFolders(state: GameState, now: number): void {
  const shop = state.shop;
  if (now < shop.since) shop.since = now; // clock rolled back
  if (shop.ready >= SHOP_FOLDER_CAP) {
    shop.since = now;
    return;
  }
  const earned = Math.floor((now - shop.since) / FOLDER_MS);
  if (earned <= 0) return;
  shop.ready = Math.min(SHOP_FOLDER_CAP, shop.ready + earned);
  shop.since = shop.ready >= SHOP_FOLDER_CAP ? now : shop.since + earned * FOLDER_MS;
}

/** Folders ready and the time until the next one (0 when the cap is full). */
export function shopFolderStatus(state: GameState, now: number): { ready: number; nextIn: number } {
  syncShopFolders(state, now);
  const shop = state.shop;
  return { ready: shop.ready, nextIn: shop.ready >= SHOP_FOLDER_CAP ? 0 : Math.max(0, shop.since + FOLDER_MS - now) };
}

export type ShopFolderKind = 'normal' | 'gold' | 'red';

/** Kind of the next shop folder: every 5th is gold, every 50th red. */
export function nextShopFolderKind(state: GameState): ShopFolderKind {
  const n = state.shop.opened + 1;
  if (n % SHOP_RED_EVERY === 0) return 'red';
  if (n % SHOP_GOLD_EVERY === 0) return 'gold';
  return 'normal';
}

export interface ShopFolder {
  kind: ShopFolderKind;
  insights: number;
  cvs: CvDraw[];
  advisors: AdvisorId[];
}

export function folderInsights(state: GameState, kind: 'normal' | 'gold'): number {
  const [lo, hi] = FOLDER_INSIGHTS[kind];
  return Math.round(nextInt(state.rng, lo, hi) * folderInsightScale(state.years));
}

/** Opens a free shop folder. Red: a guaranteed Advisor card plus what three gold folders hold. */
export function openShopFolder(state: GameState, now: number): ShopFolder | null {
  syncShopFolders(state, now);
  if (state.shop.ready <= 0) return null;
  const kind = nextShopFolderKind(state);
  state.shop.ready -= 1;
  if (state.shop.ready === SHOP_FOLDER_CAP - 1) state.shop.since = now;
  state.shop.opened += 1;
  const folder: ShopFolder = { kind, insights: 0, cvs: [], advisors: [] };
  const golds = kind === 'red' ? 3 : kind === 'gold' ? 1 : 0;
  for (let i = 0; i < golds; i++) {
    folder.insights += folderInsights(state, 'gold');
    folder.cvs.push(...drawGoldCvs(state, FOLDER_CVS.gold));
  }
  if (kind === 'normal') {
    folder.insights += folderInsights(state, 'normal');
    folder.cvs.push(...drawCvs(state, FOLDER_CVS.normal));
  }
  if (kind === 'red') {
    const id = pick(state.rng, ADVISOR_IDS);
    addAdvisorCard(state, id);
    folder.advisors.push(id);
  }
  state.insights += folder.insights;
  state.stats.insightsEarned = (state.stats.insightsEarned ?? 0) + folder.insights;
  state.stats.foldersOpened = (state.stats.foldersOpened ?? 0) + 1;
  return folder;
}

/** Buys an Insight pack with Stock Options. Returns the Insights received (0 if unaffordable). */
export function buyInsightPack(state: GameState, packId: (typeof INSIGHT_PACKS)[number]['id']): number {
  const pack = INSIGHT_PACKS.find((p) => p.id === packId);
  if (!pack || state.stockOptions < pack.cost) return 0;
  state.stockOptions -= pack.cost;
  const n = insightPackAmount(pack.base, state.years);
  state.insights += n;
  return n;
}
