import { DEPT_IDS, TIER_COUNT, type DeptId } from './departments';

/**
 * CV cards.
 *  - Grey employee CV, one per generator ("kitchen:0" = Intern).
 *    Level L: that generator produces ×2^(L-1) of the thing below it.
 *  - Blue manager CV, one per department ("kitchen:mgr").
 *    Level L: every generator of the department produces ×2^(L-1).
 *  - Gold Vision manager CV, one per department ("kitchen:vis").
 *    Level L: that department's Vision gives ×2^(L-1) VIS per second.
 */
export type CvKind = 'employee' | 'manager' | 'vision';

export interface CvConfig {
  id: string;
  kind: CvKind;
  dept: DeptId;
  /** 0-based tier for employee CVs; undefined for managers. */
  tier?: number;
}

export const MANAGER = 'mgr';
export const VISION = 'vis';

export const cvId = (dept: DeptId, tier: number | typeof MANAGER | typeof VISION) => `${dept}:${tier}`;

export const CVS: CvConfig[] = DEPT_IDS.flatMap((dept) => [
  ...Array.from({ length: TIER_COUNT }, (_, tier): CvConfig => ({ id: cvId(dept, tier), kind: 'employee', dept, tier })),
  { id: cvId(dept, MANAGER), kind: 'manager', dept },
  { id: cvId(dept, VISION), kind: 'vision', dept },
]);

export const CV_BY_ID: Record<string, CvConfig> = Object.fromEntries(CVS.map((c) => [c.id, c]));

/**
 * Year in the corporation from which a CV can be found in letters and packs
 * (and headhunted). Year 1: Intern and Intern Coordinator only; year 2 adds the
 * Kitchen manager; year 4 the Kitchen Vision manager. The rest is a first draft.
 */
export const CV_UNLOCK_YEAR: Record<string, number> = {
  'kitchen:0': 1,
  'kitchen:1': 1,
  'kitchen:mgr': 2,
  'kitchen:2': 2,
  'kitchen:3': 3,
  'kitchen:vis': 4,
  'kitchen:4': 6,

  'comms:0': 3,
  'comms:1': 3,
  'comms:2': 4,
  'comms:mgr': 4,
  'comms:3': 5,
  'comms:vis': 6,
  'comms:4': 7,

  'controlling:0': 5,
  'controlling:1': 5,
  'controlling:2': 6,
  'controlling:mgr': 6,
  'controlling:3': 7,
  'controlling:vis': 8,
  'controlling:4': 8,

  'strategy:0': 7,
  'strategy:1': 7,
  'strategy:2': 8,
  'strategy:mgr': 8,
  'strategy:3': 9,
  'strategy:vis': 10,
  'strategy:4': 9,

  'meetings:0': 9,
  'meetings:1': 9,
  'meetings:2': 10,
  'meetings:mgr': 10,
  'meetings:3': 11,
  'meetings:vis': 12,
  'meetings:4': 10,
};

/** Cards needed to go from level L to L+1 (index 0 = level 1 → 2). Level 11 is the max. */
export const CV_LEVEL_NEED = [2, 4, 10, 25, 50, 100, 250, 500, 1000, 2000];
/** Insights every upgrade also costs (index 0 = level 1 → 2), so CVs are not upgraded the moment cards arrive. */
export const CV_UPGRADE_INSIGHTS = [50, 100, 200, 500, 800, 1000, 2000, 4000, 8000, 20000];
export const CV_MAX_LEVEL = CV_LEVEL_NEED.length + 1;

/**
 * Drop weights per card in letters and packs. Kinds with nothing to find yet
 * are left out and the rest is rescaled; the game always shows the real odds
 * for your year (Google Play loot box policy).
 */
export const CV_DROP_WEIGHTS: Record<CvKind, number> = { employee: 80, manager: 13, vision: 7 };

/** Insights to headhunt one specific CV. */
export const CV_HEADHUNT_COST: Record<CvKind, number> = { employee: 30, manager: 150, vision: 200 };
