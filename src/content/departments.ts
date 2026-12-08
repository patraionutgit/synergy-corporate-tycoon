import { BALANCE } from './balance';

export const DEPT_IDS = ['kitchen', 'comms', 'controlling', 'strategy', 'meetings'] as const;
export type DeptId = (typeof DEPT_IDS)[number];

export interface TierConfig {
  /** Icon key in assets/icons.tsx */
  icon: string;
  /** Tier 2+: base number of units of the tier below a unit costs (0 for tier 1). Every unit also costs VIS (hireVisCost: role place + department place). */
  costPrev: number;
  /** Tier 1: work units (coffee, emails...) per unit per cycle. Tier k: units of tier k-1. */
  output: number;
  /** Year in the corporation from which this tier can be unlocked (higher tiers come with the years). */
  unlockYear: number;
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

function tiers(t1Output: number, icons: string[]): TierConfig[] {
  return icons.map((icon, i) => ({
    icon,
    costPrev: prev[i],
    output: i === 0 ? t1Output : BALANCE.tierOutput[i],
    unlockYear: BALANCE.tierUnlockYear[i],
  }));
}

export const DEPARTMENTS: Record<DeptId, DeptConfig> = {
  kitchen: {
    id: 'kitchen',
    unlock: null,
    tiers: tiers(1, ['mug', 'badge', 'gradcap', 'university', 'coffeemachine', 'wrench', 'cloche', 'heart', 'sack', 'plant', 'rocket', 'factory', 'fedora', 'futures', 'robotarm', 'spacestation', 'dome', 'mars', 'portal', 'beanking', 'supernova', 'bigbean']),
  },
  comms: {
    id: 'comms',
    unlock: { after: 'kitchen', amount: 5e6 },
    tiers: tiers(6, ['laptop', 'envelope', 'clipboard', 'briefcase', 'director', 'megaphone', 'starbadge', 'newspaper', 'papers', 'server', 'satellite', 'cloud', 'fishhook', 'mindwave', 'sleep', 'hologram', 'shades', 'notes', 'ringplanet', 'alien', 'wormhole', 'thermometer']),
  },
  controlling: {
    id: 'controlling',
    unlock: { after: 'comms', amount: 1e9 },
    tiers: tiers(3, ['calculator', 'sheet', 'bubble', 'trophy', 'globe', 'magnifier', 'drop', 'robot', 'atom', 'gavel', 'moon', 'eye', 'hood', 'rewind', 'ledger', 'dyson', 'asteroid', 'stamp', 'scroll', 'cubegrid', 'telescope', 'scales']),
  },
  strategy: {
    id: 'strategy',
    unlock: { after: 'controlling', amount: 1e12 },
    tiers: tiers(2, ['projector', 'consultant', 'tower', 'bigfour', 'butterfly', 'bulb', 'mic', 'book', 'pyramid', 'mountain', 'crystal', 'spiral', 'candle', 'zodiac', 'mirror', 'reactor', 'sun', 'gear', 'matrix4', 'galaxybrain', 'flame', 'tablet']),
  },
  meetings: {
    id: 'meetings',
    unlock: { after: 'strategy', amount: 1e15 },
    tiers: tiers(1, ['stopwatch', 'calendar', 'postit', 'palm', 'yacht', 'podium', 'ticket', 'tent', 'pie', 'flags', 'vr', 'hourglass', 'nestedcal', 'door', 'lizard', 'vat', 'bunker', 'hollowearth', 'clapper', 'ufo', 'loop', 'raisedhand']),
  },
};

export const TIER_COUNT = 22;
