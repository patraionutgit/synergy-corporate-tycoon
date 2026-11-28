import { BALANCE } from './balance';

export const DEPT_IDS = ['kitchen', 'comms', 'controlling', 'strategy', 'meetings'] as const;
export type DeptId = (typeof DEPT_IDS)[number];

export interface CrossCost {
  dept: DeptId;
  amount: number;
}

export interface TierConfig {
  /** Icon key in ui/icons.tsx */
  icon: string;
  /** VIS cost per unit (flat, does not grow with units owned). */
  costVis: number;
  /** Optional cost in another department's resource. */
  cross?: CrossCost;
  /** Tier 1: resource per unit per cycle. Tier k: units of tier k-1 per unit per cycle. */
  output: number;
  /** Rank index needed before this tier can be hired (tier 5 is locked behind ranks). */
  unlockRank: number;
}

export interface DeptConfig {
  id: DeptId;
  /** Rank index at which the department opens. */
  unlockRank: number;
  /** Visibility per stock^0.6 when presenting. */
  presentK: number;
  tiers: TierConfig[];
}

const g = BALANCE.tierCostGrowth;
const cost = (t1: number, tier: number) => t1 * Math.pow(g, tier);

export const DEPARTMENTS: Record<DeptId, DeptConfig> = {
  kitchen: {
    id: 'kitchen',
    unlockRank: 0,
    presentK: 2,
    tiers: [
      { icon: 'mug', costVis: cost(15, 0), output: 1, unlockRank: 0 },
      { icon: 'badge', costVis: cost(15, 1), output: 1, unlockRank: 0 },
      { icon: 'gradcap', costVis: cost(15, 2), output: 1, unlockRank: 0 },
      { icon: 'university', costVis: cost(15, 3), cross: { dept: 'strategy', amount: 4_000 }, output: 0.5, unlockRank: 0 },
      { icon: 'coffeemachine', costVis: cost(15, 4), cross: { dept: 'meetings', amount: 50_000 }, output: 0.5, unlockRank: 5 },
    ],
  },
  comms: {
    id: 'comms',
    unlockRank: 0,
    presentK: 0.9,
    tiers: [
      { icon: 'laptop', costVis: cost(60, 0), output: 6, unlockRank: 0 },
      { icon: 'envelope', costVis: cost(60, 1), output: 1, unlockRank: 0 },
      { icon: 'clipboard', costVis: cost(60, 2), output: 1, unlockRank: 0 },
      { icon: 'briefcase', costVis: cost(60, 3), cross: { dept: 'kitchen', amount: 90_000 }, output: 0.5, unlockRank: 0 },
      { icon: 'director', costVis: cost(60, 4), cross: { dept: 'controlling', amount: 2_000_000 }, output: 0.5, unlockRank: 6 },
    ],
  },
  controlling: {
    id: 'controlling',
    unlockRank: 1,
    presentK: 1.6,
    tiers: [
      { icon: 'calculator', costVis: cost(300, 0), output: 3, unlockRank: 0 },
      { icon: 'sheet', costVis: cost(300, 1), output: 1, unlockRank: 0 },
      { icon: 'bubble', costVis: cost(300, 2), cross: { dept: 'comms', amount: 20_000 }, output: 1, unlockRank: 0 },
      { icon: 'trophy', costVis: cost(300, 3), cross: { dept: 'kitchen', amount: 120_000 }, output: 0.5, unlockRank: 0 },
      { icon: 'globe', costVis: cost(300, 4), cross: { dept: 'strategy', amount: 5_000_000 }, output: 0.5, unlockRank: 7 },
    ],
  },
  strategy: {
    id: 'strategy',
    unlockRank: 2,
    presentK: 3,
    tiers: [
      { icon: 'projector', costVis: cost(2_000, 0), output: 2, unlockRank: 0 },
      { icon: 'consultant', costVis: cost(2_000, 1), output: 1, unlockRank: 0 },
      { icon: 'tower', costVis: cost(2_000, 2), cross: { dept: 'controlling', amount: 60_000 }, output: 1, unlockRank: 0 },
      { icon: 'bigfour', costVis: cost(2_000, 3), cross: { dept: 'comms', amount: 5_000_000 }, output: 0.5, unlockRank: 0 },
      { icon: 'butterfly', costVis: cost(2_000, 4), cross: { dept: 'meetings', amount: 20_000_000 }, output: 0.5, unlockRank: 8 },
    ],
  },
  meetings: {
    id: 'meetings',
    unlockRank: 5,
    presentK: 5,
    tiers: [
      { icon: 'stopwatch', costVis: cost(50_000, 0), output: 1, unlockRank: 0 },
      { icon: 'calendar', costVis: cost(50_000, 1), output: 1, unlockRank: 0 },
      { icon: 'postit', costVis: cost(50_000, 2), cross: { dept: 'strategy', amount: 200_000 }, output: 1, unlockRank: 0 },
      { icon: 'palm', costVis: cost(50_000, 3), cross: { dept: 'kitchen', amount: 50_000_000 }, output: 0.5, unlockRank: 0 },
      { icon: 'yacht', costVis: cost(50_000, 4), cross: { dept: 'controlling', amount: 1_000_000_000 }, output: 0.5, unlockRank: 9 },
    ],
  },
};

export const TIER_COUNT = 5;
