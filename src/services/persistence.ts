import { deserialize, newGame, serialize, type GameState } from '../engine';
import { storage } from './platform';

const PRIMARY = 'synergy.save';
const BACKUP = 'synergy.save.bak';

/** Loads the primary save, falls back to the backup slot, then to a new game. */
export async function loadGame(): Promise<{ state: GameState; fresh: boolean }> {
  for (const key of [PRIMARY, BACKUP]) {
    const raw = await storage.get(key);
    if (!raw) continue;
    try {
      return { state: deserialize(raw), fresh: false };
    } catch (e) {
      console.warn(`Save slot ${key} unreadable`, e);
    }
  }
  const seed = (Math.random() * 2 ** 32) >>> 0;
  return { state: newGame(seed, Date.now()), fresh: true };
}

let lastGood: string | null = null;

/** Writes the save. The previous good save is kept in the backup slot. */
export async function saveGame(state: GameState): Promise<void> {
  state.lastWall = Date.now();
  const json = serialize(state);
  if (lastGood) await storage.set(BACKUP, lastGood);
  await storage.set(PRIMARY, json);
  lastGood = json;
}

export async function wipeSave(): Promise<void> {
  lastGood = null;
  await storage.remove(PRIMARY);
  await storage.remove(BACKUP);
}
