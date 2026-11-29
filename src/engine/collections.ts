import { COLLECTION_STEPS } from '../content/collections';
import { CVS } from '../content/cvs';
import type { DeptId } from '../content/departments';
import { isCvFound } from './cvs';
import type { GameState } from './types';

export const collectionSize = (dept: DeptId) => CVS.filter((c) => c.dept === dept).length;

export function collectionFound(state: GameState, dept: DeptId): number {
  return CVS.filter((c) => c.dept === dept && isCvFound(state, c.id)).length;
}

/** Production bonus of a department's CV collection (0.05 = +5 %). */
export function collectionBonus(state: GameState, dept: DeptId): number {
  const found = collectionFound(state, dept);
  let bonus = 0;
  for (const s of COLLECTION_STEPS) if (found >= s.found) bonus = s.bonus;
  return bonus;
}

/** Next step of a department's collection, or null when it is complete. */
export function nextCollectionStep(state: GameState, dept: DeptId): { found: number; bonus: number } | null {
  const found = collectionFound(state, dept);
  return COLLECTION_STEPS.find((s) => found < s.found) ?? null;
}
