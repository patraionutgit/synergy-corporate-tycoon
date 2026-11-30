/**
 * Advisors: special cards bought with Stock Options (and found in red shop folders).
 *  - Vision Advisor: all VIS per second ×2, ×4, ×8, ×16, ×32, ×64 (levels 1–6).
 *  - Production Advisor: every role in every department produces ×2 … ×64.
 *  - Luck Advisor: +5 % … +30 % luck (a chance that a finished cycle produces double).
 */
export type AdvisorId = 'vision' | 'production' | 'luck';

export const ADVISOR_IDS: AdvisorId[] = ['vision', 'production', 'luck'];

/** Cards needed to go from level L to L+1 (index 0 = level 1 → 2). Level 6 is the max. */
export const ADVISOR_LEVEL_NEED = [2, 4, 10, 20, 40];
export const ADVISOR_MAX_LEVEL = ADVISOR_LEVEL_NEED.length + 1;

/** Stock Options for one Advisor card of your choice. */
export const ADVISOR_CARD_COST = 20;
/** Each card bought makes that Advisor's next card cost this much more (20, 30, 45, 68...). */
export const ADVISOR_CARD_GROWTH = 1.5;

/** Multiplier of the Vision and Production Advisors at a level (0 = not owned). */
export function advisorMult(level: number): number {
  return level <= 0 ? 1 : Math.pow(2, level);
}

/** Luck of the Luck Advisor per level (index = level; 0 = not owned). */
export const ADVISOR_LUCK = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3];

/**
 * Luck of a department's Luck Manager CV per CV level (index = level − 1):
 * 0 %, 5 %, 7.5 %, 10 %, 13 %, 16 %, 20 %, then +4 % per level up to level 11.
 */
export const LUCK_MANAGER = [0, 0.05, 0.075, 0.1, 0.13, 0.16, 0.2, 0.24, 0.28, 0.32, 0.36];

/** Luck can never make every cycle double. */
export const MAX_LUCK = 0.9;
/** Luck is a critical strike: a lucky payout makes this many times the usual amount. */
export const CRIT_MULT = 3;

/** Free folders in the shop: one every few hours, stored up to a cap. */
export const SHOP_FOLDER_HOURS = 3;
export const SHOP_FOLDER_CAP = 2;
/** Every Nth shop folder is gold, every Mth is red (an Advisor card + three gold folders). */
export const SHOP_GOLD_EVERY = 5;
export const SHOP_RED_EVERY = 50;

/** Stock Options paid by every yearly review. */
export function yearlyStockOptions(year: number): number {
  return 10 + Math.floor(year / 2);
}

/** Insight packs in the shop (bought with Stock Options); the amount grows with your years. */
export const INSIGHT_PACKS = [
  { id: 'small', cost: 10, base: 200 },
  { id: 'big', cost: 40, base: 1000 },
] as const;

export function insightPackAmount(base: number, years: number): number {
  return Math.round(base * Math.pow(1.06, Math.max(0, years - 1)));
}
