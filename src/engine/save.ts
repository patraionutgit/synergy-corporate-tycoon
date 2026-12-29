import { Decimal } from './decimal';
import { SAVE_VERSION, newGame } from './state';
import { TIER_COUNT } from '../content/departments';
import { rankForYear } from './rank';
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
  // v2 → v3: presenting was removed (tier 1 pays VIS directly). Leftover stock is paid out once,
  // presents become taps, the assistant setting goes away.
  2: (raw) => {
    const depts: any = {};
    let visBonus = 0;
    for (const [id, d] of Object.entries<any>(raw.depts ?? {})) {
      const stock = Number(d?.resource?.$d ?? 0);
      if (Number.isFinite(stock)) visBonus += stock;
      depts[id] = { gens: d.gens };
    }
    const { presents, bestPresent, ...stats } = raw.stats ?? {};
    void presents;
    void bestPresent;
    const { presents: lifePresents, ...life } = raw.life ?? {};
    const { assistant, ...settings } = raw.settings ?? {};
    void assistant;
    const vis = Number(raw.vis?.$d ?? 0) + visBonus * 0.1;
    return {
      ...raw,
      version: 3,
      vis: { $d: String(vis) },
      depts,
      stats: { ...stats, taps: { kitchen: 0, comms: 0, controlling: 0, strategy: 0, meetings: 0 }, bestVisRate: { $d: '0' } },
      life: { ...life, taps: typeof lifePresents === 'number' ? lifePresents : 0 },
      settings,
    };
  },
  // v3 → v4: VIS comes from Vision per second; departments keep a work stock and a Vision level;
  // Insights generator upgrades became CV cards (old levels are dropped, CVs start at level 1).
  3: (raw) => {
    const depts: any = {};
    for (const [id, d] of Object.entries<any>(raw.depts ?? {})) depts[id] = { resource: { $d: '0' }, vision: 0, gens: d.gens };
    const { genLevels, ...rest } = raw;
    void genLevels;
    return { ...rest, version: 4, depts, cvs: {} };
  },
  // v4 → v5: years in the corporation (one per reset so far); departments now open by production.
  4: (raw) => ({ ...raw, version: 5, years: 1 + (raw.life?.promotions ?? 0) + (raw.life?.jobHops ?? 0) }),
  // v5 → v6: KPIs give normal / gold folders.
  5: (raw) => ({ ...raw, version: 6, folders: {} }),
  // v6 → v7: tiers above the first are unlocked with saved work; keep every tier you already have.
  6: (raw) => {
    const depts: any = {};
    for (const [id, d] of Object.entries<any>(raw.depts ?? {})) {
      const gens: any[] = d.gens ?? [];
      let open = 1;
      gens.forEach((g, i) => {
        if (Number(g?.owned?.$d ?? 0) > 0) open = Math.max(open, i + 1);
      });
      depts[id] = { ...d, tiersOpen: open };
    }
    return { ...raw, version: 7, depts };
  },
  // v7 → v8: 12 roles per department, rank titles spread over the years, KPIs per year.
  7: (raw) => {
    const depts: any = {};
    for (const [id, d] of Object.entries<any>(raw.depts ?? {})) {
      const gens = [...(d.gens ?? [])];
      while (gens.length < TIER_COUNT) gens.push({ owned: { $d: '0' }, progress: 0, peakExp: 0 });
      depts[id] = { ...d, gens };
    }
    const years = typeof raw.years === 'number' ? raw.years : 1;
    return { ...raw, version: 8, depts, rank: rankForYear(years), okrDone: [], okrClaimed: [], folders: {}, reviewReady: false };
  },
  // v8 → v9: remember the highest role ever unlocked (the office hides roles beyond the next one).
  8: (raw) => {
    const discovered: any = {};
    for (const [id, d] of Object.entries<any>(raw.depts ?? {})) discovered[id] = Math.max(0, (d.tiersOpen ?? 1) - 1);
    return { ...raw, version: 9, discovered };
  },
  // v9 → v10: Advisors and free shop folders (the old daily gift is gone).
  9: (raw) => ({ ...raw, version: 10, advisors: {}, shop: { ready: 1, since: Date.now(), opened: 0 } }),
  // v10 → v11: perfect attendance streak and the notifications setting.
  10: (raw) => ({ ...raw, version: 11, attendance: { streak: 0, lastDay: 0 }, settings: { ...raw.settings, notifications: true } }),
  // v11 → v12: 22 roles per department (10 new ones on top).
  11: (raw) => {
    const depts: any = {};
    for (const [id, d] of Object.entries<any>(raw.depts ?? {})) {
      const gens = [...(d.gens ?? [])];
      while (gens.length < TIER_COUNT) gens.push({ owned: { $d: '0' }, progress: 0, peakExp: 0 });
      depts[id] = { ...d, gens };
    }
    return { ...raw, version: 12, depts };
  },
  // v12 → v13: random office events are gone (emails with bonuses instead), TAP x10 added.
  12: (raw) => {
    const rest = { ...raw };
    delete rest.event;
    delete rest.nextEventAt;
    const campaigns = (raw.buffs ?? []).filter((b: any) => !/^(uselessMeeting|replyAllStorm|fridayDeadline)/.test(b.source));
    return { ...rest, version: 13, buffs: campaigns, tapBoostUntil: 0, mailAt: (raw.time ?? 0) + 30_000, mailUntil: 0 };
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
