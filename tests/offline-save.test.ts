import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/content/balance';
import {
  D,
  MIGRATIONS,
  SAVE_VERSION,
  advance,
  applyOffline,
  deserialize,
  migrate,
  newGame,
  serialize,
} from '../src/engine';

describe('offline progress', () => {
  it('matches the tick simulation closely for a tier chain', () => {
    const a = newGame(1, 0);
    a.settings.assistant = false;
    a.depts.comms.gens[1].owned = D(3);
    a.depts.comms.gens[2].owned = D(1);
    // Clone through a save round-trip (keeps Decimal instances).
    const b2 = deserialize(serialize(a));
    advance(a, 120_000, 10);
    applyOffline(b2, 120_000);
    const ta = a.depts.comms.resource.toNumber();
    const tb = b2.depts.comms.resource.toNumber();
    expect(Math.abs(ta - tb) / ta).toBeLessThan(0.08);
  });

  it('caps credited time at 8 hours', () => {
    const s = newGame(1, 0);
    s.settings.assistant = false;
    const r = applyOffline(s, 24 * 3600_000)!;
    expect(r.capped).toBe(true);
    expect(r.creditedSec).toBe(BALANCE.offlineCapHours * 3600);
    const s2 = newGame(1, 0);
    s2.settings.assistant = false;
    applyOffline(s2, BALANCE.offlineCapHours * 3600_000);
    expect(s.depts.kitchen.resource.toNumber()).toBeCloseTo(s2.depts.kitchen.resource.toNumber(), 3);
  });

  it('coworker cards extend the cap and boost offline earnings', () => {
    const s = newGame(1, 0);
    s.settings.assistant = false;
    s.cards.vacation = { level: 1, dupes: 0, benched: false };
    const r = applyOffline(s, 24 * 3600_000)!;
    expect(r.creditedSec).toBe((BALANCE.offlineCapHours + 1) * 3600);
    const plain = newGame(1, 0);
    plain.settings.assistant = false;
    applyOffline(plain, 3600_000);
    const withCard = newGame(1, 0);
    withCard.settings.assistant = false;
    withCard.cards.vacation = { level: 1, dupes: 0, benched: false };
    applyOffline(withCard, 3600_000);
    expect(withCard.depts.kitchen.resource.toNumber() / plain.depts.kitchen.resource.toNumber()).toBeCloseTo(1.4, 2);
  });

  it('ignores clock rollback and restores morale', () => {
    const s = newGame(1, 0);
    s.morale = 20;
    expect(applyOffline(s, -5_000_000)).toBeNull();
    expect(s.depts.kitchen.resource.toNumber()).toBe(0);
    applyOffline(s, 120_000);
    expect(s.morale).toBe(100);
  });

  it('with the assistant, offline time is converted into VIS', () => {
    const s = newGame(1, 0);
    s.rank = 1;
    const r = applyOffline(s, 3600_000)!;
    expect(r.visGained.toNumber()).toBeGreaterThan(0);
  });
});

describe('save / load', () => {
  it('round-trips the full state including big numbers', () => {
    const s = newGame(7, 1000);
    s.vis = D('1.5e400');
    s.cards.excel = { level: 2, dupes: 3, benched: true };
    advance(s, 5000);
    const back = deserialize(serialize(s));
    expect(back.vis.eq(s.vis)).toBe(true);
    expect(back.cards.excel).toEqual(s.cards.excel);
    expect(back.depts.kitchen.resource.eq(s.depts.kitchen.resource)).toBe(true);
    expect(back.rng.s).toBe(s.rng.s);
    expect(back.version).toBe(SAVE_VERSION);
  });

  it('migrates a v1 save to the current version', () => {
    const v1 = JSON.parse(serialize(newGame(3, 0)));
    v1.version = 1;
    delete v1.flags;
    delete v1.settings.assistant;
    v1.stats.presents = 12;
    const migrated = migrate(v1);
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.settings.assistant).toBe(true);
    expect(migrated.stats.presents.comms).toBe(12);
    const loaded = deserialize(JSON.stringify(v1));
    expect(loaded.flags).toEqual({});
    expect(loaded.vis.toNumber()).toBe(BALANCE.startVis);
  });

  it('has a migration for every older version', () => {
    for (let v = 1; v < SAVE_VERSION; v++) expect(MIGRATIONS[v]).toBeTypeOf('function');
  });

  it('rejects saves from the future and garbage', () => {
    expect(() => migrate({ version: SAVE_VERSION + 1 })).toThrow();
    expect(() => deserialize('not json')).toThrow();
  });
});
