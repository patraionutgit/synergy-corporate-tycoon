import { CVS } from '../src/content/cvs';
import type { GameState } from '../src/engine';

/** Gives every generator its first CV, so they all work on their own (no taps needed). */
export function automateAll<T extends GameState>(s: T): T {
  for (const c of CVS) if (c.kind === 'employee') s.cvs[c.id] = { level: 1, cards: 1 };
  return s;
}
