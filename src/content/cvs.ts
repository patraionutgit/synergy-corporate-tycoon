import { BALANCE } from './balance';
import { DEPT_IDS, TIER_COUNT, type DeptId } from './departments';

/**
 * CV cards.
 *  - Grey employee CV, one per generator ("kitchen:0" = Intern).
 *    Level L: that generator produces ×2^(L-1) of the thing below it.
 *  - Blue manager CV, one per department ("kitchen:mgr").
 *    Level L: every generator of the department produces ×2^(L-1).
 *  - Gold Vision manager CV, one per department ("kitchen:vis").
 *    Level L: that department's Vision gives ×2^(L-1) VIS per second.
 *  - Green Luck manager CV ("kitchen:luck"): the chance of a critical strike.
 *  - Red Crisis manager CV ("kitchen:crit"): the size of a critical strike,
 *    x3 base × 2^L (level 1 x6, level 2 x12 ... level 11 x6,144).
 */
export type CvKind = 'employee' | 'manager' | 'vision' | 'luck' | 'crit';

export interface CvConfig {
  id: string;
  kind: CvKind;
  dept: DeptId;
  /** 0-based tier for employee CVs; undefined for managers. */
  tier?: number;
}

export const MANAGER = 'mgr';
export const VISION = 'vis';
export const LUCK = 'luck';
export const CRIT = 'crit';

export const cvId = (dept: DeptId, tier: number | typeof MANAGER | typeof VISION | typeof LUCK | typeof CRIT) => `${dept}:${tier}`;

export const CVS: CvConfig[] = DEPT_IDS.flatMap((dept) => [
  ...Array.from({ length: TIER_COUNT }, (_, tier): CvConfig => ({ id: cvId(dept, tier), kind: 'employee', dept, tier })),
  { id: cvId(dept, MANAGER), kind: 'manager', dept },
  { id: cvId(dept, VISION), kind: 'vision', dept },
  { id: cvId(dept, LUCK), kind: 'luck', dept },
  { id: cvId(dept, CRIT), kind: 'crit', dept },
]);

export const CV_BY_ID: Record<string, CvConfig> = Object.fromEntries(CVS.map((c) => [c.id, c]));

/**
 * Year in the corporation from which a CV can be found in folders and packs
 * (and headhunted). Year 1: Intern and Intern Coordinator only; year 2 adds the
 * Kitchen manager; year 4 the Kitchen Vision manager. Each department starts at
 * DEPT_CV_YEAR; higher roles follow their own unlock year.
 */
const DEPT_CV_YEAR: Record<DeptId, number> = { kitchen: 1, comms: 3, controlling: 6, strategy: 10, meetings: 15 };
/** Luck Manager CVs: Kitchen from year 5, Communications 15, Controlling 25, Strategy 35, Meetings 45. */
const LUCK_YEAR: Record<DeptId, number> = { kitchen: 5, comms: 15, controlling: 25, strategy: 35, meetings: 45 };
/** Crisis Manager CVs (critical strike size) come two years after the department's Luck Manager. */
const CRIT_YEAR_AFTER_LUCK = 2;

function unlockYearFor(dept: DeptId, kind: CvKind, tier?: number): number {
  const base = DEPT_CV_YEAR[dept];
  if (kind === 'manager') return base + 1;
  if (kind === 'vision') return base + 3;
  if (kind === 'luck') return LUCK_YEAR[dept];
  if (kind === 'crit') return LUCK_YEAR[dept] + CRIT_YEAR_AFTER_LUCK;
  const t = tier ?? 0;
  if (t <= 1) return base;
  return Math.max(base + t - 1, BALANCE.tierUnlockYear[t] + 1);
}

export const CV_UNLOCK_YEAR: Record<string, number> = Object.fromEntries(CVS.map((c) => [c.id, unlockYearFor(c.dept, c.kind, c.tier)]));

/** Cards needed to go from level L to L+1 (index 0 = level 1 → 2). Level 11 is the max. */
export const CV_LEVEL_NEED = [2, 4, 10, 25, 50, 100, 250, 500, 1000, 2000];
/** Insights every upgrade also costs (index 0 = level 1 → 2), so CVs are not upgraded the moment cards arrive. */
export const CV_UPGRADE_INSIGHTS = [50, 100, 200, 500, 800, 1000, 2000, 4000, 8000, 20000];
export const CV_MAX_LEVEL = CV_LEVEL_NEED.length + 1;
/** Epic managers (manager, Vision, Luck and Crisis CVs) cost more Insights per upgrade: 100, 500, 1000, 2500, 6000, then about ×2.5 a level. */
export const MANAGER_UPGRADE_INSIGHTS = [100, 500, 1000, 2500, 6000, 15000, 35000, 80000, 200000, 500000];

/**
 * Drop weights per card in letters and packs. Kinds with nothing to find yet
 * are left out and the rest is rescaled; the game always shows the real odds
 * for your year (Google Play loot box policy).
 */
export const CV_DROP_WEIGHTS: Record<CvKind, number> = { employee: 78, manager: 12, vision: 6, luck: 4, crit: 4 };

/** CV kinds that upgrade at the epic manager price (MANAGER_UPGRADE_INSIGHTS). */
export const EPIC_KINDS: CvKind[] = ['manager', 'vision', 'luck', 'crit'];

/** Insights to headhunt one specific CV. */
export const CV_HEADHUNT_COST: Record<CvKind, number> = { employee: 30, manager: 150, vision: 200, luck: 200, crit: 200 };
