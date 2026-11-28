import { BALANCE } from './balance';

export const DEPT_IDS = ['kitchen', 'comms', 'controlling', 'strategy', 'meetings'] as const;
export type DeptId = (typeof DEPT_IDS)[number];

export interface TierConfig {
  /** Icon key in assets/icons.tsx */
  icon: string;
  /** Tier 1 only: base VIS price of a unit (0 for higher tiers, which cost no VIS). */
  costVis: number;
  /** Tier 2+: base number of units of the tier below a unit costs (0 for tier 1). */
  costPrev: number;
  /** Tier 1: work units per unit per cycle (each worth `visPerUnit` VIS). Tier k: units of tier k-1. */
  output: number;
  /** Rank index needed before this tier can be hired (tier 5 is locked behind ranks). */
  unlockRank: number;
}

export interface DeptConfig {
  id: DeptId;
  /** Rank index at which the department opens. */
  unlockRank: number;
  /** Visibility earned per unit of work (coffee, email...) produced by tier 1. */
  visPerUnit: number;
  tiers: TierConfig[];
}

const prev = BALANCE.prevTierCost;

function tiers(t1Cost: number, t1Output: number, icons: string[], tier5Rank: number): TierConfig[] {
  return icons.map((icon, i) => ({
    icon,
    costVis: i === 0 ? t1Cost : 0,
    costPrev: prev[i],
    output: i === 0 ? t1Output : BALANCE.tierOutput[i],
    unlockRank: i === 4 ? tier5Rank : 0,
  }));
}

export const DEPARTMENTS: Record<DeptId, DeptConfig> = {
  kitchen: {
    id: 'kitchen',
    unlockRank: 0,
    visPerUnit: 1,
    tiers: tiers(15, 1, ['mug', 'badge', 'gradcap', 'university', 'coffeemachine'], 5),
  },
  comms: {
    id: 'comms',
    unlockRank: 0,
    visPerUnit: 0.5,
    tiers: tiers(60, 6, ['laptop', 'envelope', 'clipboard', 'briefcase', 'director'], 6),
  },
  controlling: {
    id: 'controlling',
    unlockRank: 1,
    visPerUnit: 4,
    tiers: tiers(300, 3, ['calculator', 'sheet', 'bubble', 'trophy', 'globe'], 7),
  },
  strategy: {
    id: 'strategy',
    unlockRank: 2,
    visPerUnit: 24,
    tiers: tiers(2_000, 2, ['projector', 'consultant', 'tower', 'bigfour', 'butterfly'], 8),
  },
  meetings: {
    id: 'meetings',
    unlockRank: 5,
    visPerUnit: 700,
    tiers: tiers(50_000, 1, ['stopwatch', 'calendar', 'postit', 'palm', 'yacht'], 9),
  },
};

export const TIER_COUNT = 5;
