import type { DeptId } from './departments';

export interface RankConfig {
  id: string;
  /** Rewards granted when you are promoted INTO this rank. */
  promoInsights: number;
  promoPacks: number;
  promoStockOptions: number;
  /** Feedback line key used for both "Strengths" and "Areas to grow". */
  feedbackKey: string;
}

export const RANKS: RankConfig[] = [
  { id: 'intern', promoInsights: 0, promoPacks: 0, promoStockOptions: 0, feedbackKey: 'fb.intern' },
  { id: 'junior_associate', promoInsights: 60, promoPacks: 1, promoStockOptions: 5, feedbackKey: 'fb.jr' },
  { id: 'associate', promoInsights: 150, promoPacks: 2, promoStockOptions: 5, feedbackKey: 'fb.assoc' },
  { id: 'senior_associate', promoInsights: 220, promoPacks: 2, promoStockOptions: 5, feedbackKey: 'fb.sr' },
  { id: 'team_lead', promoInsights: 300, promoPacks: 2, promoStockOptions: 10, feedbackKey: 'fb.tl' },
  { id: 'manager', promoInsights: 400, promoPacks: 3, promoStockOptions: 10, feedbackKey: 'fb.mgr' },
  { id: 'senior_manager', promoInsights: 500, promoPacks: 3, promoStockOptions: 10, feedbackKey: 'fb.smgr' },
  { id: 'director', promoInsights: 650, promoPacks: 3, promoStockOptions: 15, feedbackKey: 'fb.dir' },
  { id: 'vp', promoInsights: 800, promoPacks: 4, promoStockOptions: 15, feedbackKey: 'fb.vp' },
  { id: 'svp', promoInsights: 1000, promoPacks: 4, promoStockOptions: 20, feedbackKey: 'fb.svp' },
  { id: 'c_level', promoInsights: 1300, promoPacks: 5, promoStockOptions: 25, feedbackKey: 'fb.c' },
  { id: 'ceo', promoInsights: 2000, promoPacks: 6, promoStockOptions: 50, feedbackKey: 'fb.ceo' },
];

export const RANK_COUNT = RANKS.length;

/** Departments unlocked by reaching a rank (derived from DEPARTMENTS, used for review rewards). */
export function deptsUnlockedAt(rank: number, depts: Record<DeptId, { unlockRank: number }>): DeptId[] {
  return (Object.keys(depts) as DeptId[]).filter((d) => depts[d].unlockRank === rank);
}
