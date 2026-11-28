import { Decimal } from './decimal';
import { SAVE_VERSION, newGame } from './state';
import type { GameState } from './types';

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Decimals are stored as {"$d": "1.5e300"} so they survive JSON. */
function encode(v: any): any {
  if (v instanceof Decimal) return { $d: v.toString() };
  if (Array.isArray(v)) return v.map(encode);
  if (v && typeof v === 'object') {
    const o: any = {};
    for (const k of Object.keys(v)) o[k] = encode(v[k]);
    return o;
  }
  return v;
}

function decode(v: any): any {
  if (Array.isArray(v)) return v.map(decode);
  if (v && typeof v === 'object') {
    if (typeof v.$d === 'string' && Object.keys(v).length === 1) return new Decimal(v.$d);
    const o: any = {};
    for (const k of Object.keys(v)) o[k] = decode(v[k]);
    return o;
  }
  return v;
}

/**
 * Migrations take the raw (encoded) save of version N and return version N+1.
 * Never edit an existing migration; add a new one and bump SAVE_VERSION.
 */
export const MIGRATIONS: Record<number, (raw: any) => any> = {
  // v1 (pre-release) had no settings.assistant, no flags and kept stats.presents as one number.
  1: (raw) => {
    const presents = typeof raw.stats?.presents === 'number' ? raw.stats.presents : 0;
    return {
      ...raw,
      version: 2,
      settings: { ...raw.settings, assistant: true },
      flags: raw.flags ?? {},
      stats: { ...raw.stats, presents: { kitchen: 0, comms: presents, controlling: 0, strategy: 0, meetings: 0 } },
    };
  },
};

export function migrate(raw: any): any {
  let cur = raw;
  let v = typeof cur.version === 'number' ? cur.version : 1;
  if (v > SAVE_VERSION) throw new Error(`Save version ${v} is newer than the game (${SAVE_VERSION})`);
  while (v < SAVE_VERSION) {
    const m = MIGRATIONS[v];
    if (!m) throw new Error(`No migration from save version ${v}`);
    cur = m(cur);
    v = cur.version;
  }
  return cur;
}

/** Fills keys that a migrated save might still miss, using a fresh game as the template. */
function withDefaults(template: any, value: any): any {
  if (value === undefined || value === null) return template;
  if (template instanceof Decimal || Array.isArray(template) || typeof template !== 'object' || template === null) {
    return value;
  }
  const out: any = { ...value };
  for (const k of Object.keys(template)) out[k] = withDefaults(template[k], value[k]);
  return out;
}

export function serialize(state: GameState): string {
  return JSON.stringify(encode(state));
}

export function deserialize(json: string): GameState {
  const raw = JSON.parse(json);
  if (!raw || typeof raw !== 'object') throw new Error('Corrupt save');
  const migrated = migrate(raw);
  const decoded = decode(migrated);
  const template = newGame(1, Date.now());
  return withDefaults(template, decoded) as GameState;
}
