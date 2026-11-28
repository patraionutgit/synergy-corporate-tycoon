import { CVS } from '../src/content/cvs';
import type { GameState } from '../src/engine';

/** Gives every generator its first CV (they work on their own) and unlocks every tier. */
export function automateAll<T extends GameState>(s: T): T {
  for (const c of CVS) if (c.kind === 'employee') s.cvs[c.id] = { level: 1, cards: 1 };
  for (const d of Object.values(s.depts)) d.tiersOpen = 5;
  return s;
}
