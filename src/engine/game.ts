import { BALANCE } from '../content/balance';
import { DEPT_IDS } from '../content/departments';
import { stepEvents } from './events';
import { computeMods, type Mods } from './modifiers';
import { checkOkrs } from './okrs';
import { assistantActive, assistantIntervalSec, assistantReserve, canPresent, present, presentCooldownSec } from './present';
import { stepProduction } from './production';
import { isDeptUnlocked } from './state';
import type { GameEvent, GameState } from './types';

/**
 * One fixed simulation step. Mutates the state in place and pushes UI
 * notifications into `out`. The UI calls this every 100 ms (accumulator).
 */
export function tick(state: GameState, dtMs: number = BALANCE.tickMs, out?: GameEvent[]): Mods {
  const mods = computeMods(state);
  const dt = dtMs / 1000;
  state.time += dtMs;

  stepProduction(state, mods, dt);

  const auto = assistantActive(state);
  const interval = assistantIntervalSec(state.rank);
  for (const dept of DEPT_IDS) {
    const ds = state.depts[dept];
    if (ds.presentCooldown > 0) ds.presentCooldown = Math.max(0, ds.presentCooldown - dt);
    if (!isDeptUnlocked(state, dept)) continue;
    const automated = mods.automated[dept];
    if (!auto && !automated) continue;
    ds.assistantTimer -= dt;
    if (ds.assistantTimer <= 0 && canPresent(state, dept)) {
      // Python Intern automation presents everything; the assistant keeps a reserve.
      present(state, dept, mods, out, true, false, automated ? undefined : assistantReserve(state, dept, mods));
      ds.assistantTimer = automated ? presentCooldownSec(dept, mods) : interval;
    }
  }

  state.morale = Math.max(0, state.morale - (BALANCE.moraleDrainPerMin / 60) * dt * mods.moraleDrain);

  for (const [id, card] of Object.entries(state.cards)) {
    if (card.activeUntil !== undefined && state.time >= card.activeUntil && state.time - dtMs < card.activeUntil) {
      out?.push({ type: 'automationEnded', card: id });
    }
  }

  stepEvents(state, mods, out);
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

