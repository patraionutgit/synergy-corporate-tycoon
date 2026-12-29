import { BALANCE } from '../content/balance';
import { computeMods, type Mods } from './modifiers';
import { checkOkrs } from './okrs';
import { addVis, stepProduction } from './production';
import { visPerSec } from './vision';
import type { GameEvent, GameState } from './types';

/**
 * One fixed simulation step. Mutates the state in place and pushes UI
 * notifications into `out`. The UI calls this every 100 ms (accumulator).
 */
export function tick(state: GameState, dtMs: number = BALANCE.tickMs, out?: GameEvent[]): Mods {
  const mods = computeMods(state);
  const dt = dtMs / 1000;
  state.time += dtMs;

  stepProduction(state, mods, dt, out);

  const rate = visPerSec(state, mods);
  addVis(state, rate.mul(dt));
  if (rate.gt(state.stats.bestVisRate)) state.stats.bestVisRate = rate;

  state.morale = Math.max(0, state.morale - (BALANCE.moraleDrainPerMin / 60) * dt * mods.moraleDrain);

  for (const [id, card] of Object.entries(state.cards)) {
    if (card.activeUntil !== undefined && state.time >= card.activeUntil && state.time - dtMs < card.activeUntil) {
      out?.push({ type: 'automationEnded', card: id });
    }
  }

  if (state.buffs.length) state.buffs = state.buffs.filter((b) => state.time < b.until);
  checkOkrs(state, out);
  return mods;
}

/** Runs many ticks (tests, sim). */
export function advance(state: GameState, totalMs: number, stepMs: number = BALANCE.tickMs, out?: GameEvent[]): void {
  let left = totalMs;
  while (left > 0) {
    const s = Math.min(stepMs, left);
    tick(state, s, out);
    left -= s;
  }
}
