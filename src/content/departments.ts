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
  /** Tier 1: work units (coffee, emails...) per unit per cycle. Tier k: units of tier k-1. */
  output: number;
  /** Rank index needed before this tier can be hired (tier 5 is locked behind ranks). */
  unlockRank: number;
}

export interface DeptUnlock {
  /** Department whose work must be produced (this year) to open this one. */
  after: DeptId;
  /** Work units of that department needed, e.g. 5M Coffee to open Communications. */
  amount: number;
}

export interface DeptConfig {
  id: DeptId;
  /** null = open from the start. Departments lock again after every reset (each year starts fresh). */
  unlock: DeptUnlock | null;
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
    unlock: null,
    tiers: tiers(15, 1, ['mug', 'badge', 'gradcap', 'university', 'coffeemachine'], 5),
  },
  comms: {
    id: 'comms',
    unlock: { after: 'kitchen', amount: 5e6 },
    tiers: tiers(60, 6, ['laptop', 'envelope', 'clipboard', 'briefcase', 'director'], 6),
  },
  controlling: {
    id: 'controlling',
    unlock: { after: 'comms', amount: 1e9 },
    tiers: tiers(300, 3, ['calculator', 'sheet', 'bubble', 'trophy', 'globe'], 7),
  },
  strategy: {
    id: 'strategy',
    unlock: { after: 'controlling', amount: 1e12 },
    tiers: tiers(2_000, 2, ['projector', 'consultant', 'tower', 'bigfour', 'butterfly'], 8),
  },
  meetings: {
    id: 'meetings',
    unlock: { after: 'strategy', amount: 1e15 },
    tiers: tiers(50_000, 1, ['stopwatch', 'calendar', 'postit', 'palm', 'yacht'], 9),
  },
};

export const TIER_COUNT = 5;
