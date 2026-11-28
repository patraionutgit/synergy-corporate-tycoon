import { BALANCE } from '../content/balance';
import { COWORKERS, COWORKER_BY_ID, RARITIES, type Rarity } from '../content/coworkers';
import { cardScale } from './modifiers';
import { pick, weighted } from './rng';
import type { GameState } from './types';

export interface PackCard {
  id: string;
  isNew: boolean;
}

export const BY_RARITY: Record<Rarity, string[]> = Object.fromEntries(
  RARITIES.map((r) => [r, COWORKERS.filter((c) => c.rarity === r).map((c) => c.id)]),
) as Record<Rarity, string[]>;

/** Draws one card using the published drop rates. */
export function drawCard(state: GameState): string {
  const rarity = weighted(state.rng, BALANCE.dropRates as Record<Rarity, number>);
  return pick(state.rng, BY_RARITY[rarity]);
}

export function addCard(state: GameState, id: string): boolean {
  const c = state.cards[id];
  if (!c || c.level < 1) {
    state.cards[id] = { level: 1, dupes: 0, benched: false };
    return true;
  }
  c.dupes += 1;
  return false;
}

export function canOpenPack(state: GameState): boolean {
  return state.packs > 0 || state.stockOptions >= BALANCE.packStockOptionCost;
}

/** Opens a CV pack (free pack first, otherwise costs Stock Options). */
export function openPack(state: GameState): PackCard[] | null {
  if (state.packs > 0) state.packs -= 1;
  else if (state.stockOptions >= BALANCE.packStockOptionCost) state.stockOptions -= BALANCE.packStockOptionCost;
  else return null;
  const cards: PackCard[] = [];
  for (let i = 0; i < BALANCE.packSize; i++) {
    const id = drawCard(state);
    cards.push({ id, isNew: addCard(state, id) });
  }
  state.stats.packsOpened += 1;
  return cards;
}

export function headhuntCost(id: string): number {
  return BALANCE.headhuntInsightCost[COWORKER_BY_ID[id].rarity];
}

/** Spends Insights to recruit (or get a dupe of) a specific coworker. */
export function headhunt(state: GameState, id: string): boolean {
  const cost = headhuntCost(id);
  if (!COWORKER_BY_ID[id] || state.insights < cost) return false;
  state.insights -= cost;
  addCard(state, id);
  return true;
}

export function dupesNeeded(id: string, level: number): number {
  return BALANCE.cardNeedBase[COWORKER_BY_ID[id].rarity] * Math.pow(2, Math.max(0, level - 1));
}

export function cardUpgradeCost(id: string, level: number): number {
  return BALANCE.cardUpgradeInsightBase[COWORKER_BY_ID[id].rarity] * level;
}

export function canUpgradeCard(state: GameState, id: string): boolean {
  const c = state.cards[id];
  if (!c || c.level < 1) return false;
  return c.dupes >= dupesNeeded(id, c.level) && state.insights >= cardUpgradeCost(id, c.level);
}

export function upgradeCard(state: GameState, id: string): boolean {
  if (!canUpgradeCard(state, id)) return false;
  const c = state.cards[id];
  c.dupes -= dupesNeeded(id, c.level);
  state.insights -= cardUpgradeCost(id, c.level);
  c.level += 1;
  return true;
}

export function toggleBench(state: GameState, id: string): boolean {
  const c = state.cards[id];
  if (!c) return false;
  if (COWORKER_BY_ID[id].effects.some((e) => e.stat === 'cannotBench')) return false;
  c.benched = !c.benched;
  return true;
}

/** Python Intern: automates a department for a while, then leaves for a competitor. */
export function automationStatus(state: GameState, id: string): 'none' | 'ready' | 'active' | 'away' {
  const cfg = COWORKER_BY_ID[id];
  const c = state.cards[id];
  if (!c || c.level < 1 || !cfg.effects.some((e) => e.stat === 'automate')) return 'none';
  if (c.activeUntil !== undefined && state.time < c.activeUntil) return 'active';
  if (c.awayUntil !== undefined && state.time < c.awayUntil) return 'away';
  return 'ready';
}

export function activateAutomation(state: GameState, id: string): boolean {
  if (automationStatus(state, id) !== 'ready') return false;
  const c = state.cards[id];
  const e = COWORKER_BY_ID[id].effects.find((x) => x.stat === 'automate');
  if (!e || e.stat !== 'automate') return false;
  c.activeUntil = state.time + e.minutes * cardScale(c.level) * 60_000;
  c.awayUntil = c.activeUntil + e.cooldownHours * 3_600_000;
  return true;
}

export function ownedCardCount(state: GameState): number {
  return Object.values(state.cards).filter((c) => c.level >= 1).length;
}
