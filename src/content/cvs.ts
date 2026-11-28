import { DEPT_IDS, TIER_COUNT, type DeptId } from './departments';

/**
 * CV cards. Every generator has a grey employee CV ("comms:0" = Junior) and
 * every department has a blue manager CV ("comms:mgr").
 *  - Employee CV level L: that generator produces ×2^(L-1).
 *  - Manager CV level L: every generator of the department produces ×2^(L-1).
 */
export type CvKind = 'employee' | 'manager';

export interface CvConfig {
  id: string;
  kind: CvKind;
  dept: DeptId;
  /** 0-based tier for employee CVs; undefined for managers. */
  tier?: number;
}

export const MANAGER = 'mgr';

export const cvId = (dept: DeptId, tier: number | typeof MANAGER) => `${dept}:${tier}`;

export const CVS: CvConfig[] = DEPT_IDS.flatMap((dept) => [
  ...Array.from({ length: TIER_COUNT }, (_, tier): CvConfig => ({ id: cvId(dept, tier), kind: 'employee', dept, tier })),
  { id: cvId(dept, MANAGER), kind: 'manager', dept },
]);

export const CV_BY_ID: Record<string, CvConfig> = Object.fromEntries(CVS.map((c) => [c.id, c]));

/** Cards needed to go from level L to L+1 (index 0 = level 1 → 2). Level 10 is the max. */
export const CV_LEVEL_NEED = [2, 4, 10, 25, 50, 100, 250, 500, 1000];
export const CV_MAX_LEVEL = CV_LEVEL_NEED.length + 1;

/** Published drop odds per card in letters and packs (Google Play loot box policy). */
export const CV_DROP_RATES: Record<CvKind, number> = { employee: 85, manager: 15 };

/** Insights to headhunt one specific CV. */
export const CV_HEADHUNT_COST: Record<CvKind, number> = { employee: 30, manager: 150 };
