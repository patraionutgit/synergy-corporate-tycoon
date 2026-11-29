import { describe, expect, it } from "vitest";
import { BALANCE } from "../src/content/balance";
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
} from "../src/engine";
import { automateAll } from "./helpers";
import { parseBackup } from "../src/services/backup";

describe("offline progress", () => {
  it("matches the tick simulation closely for a tier chain", () => {
    // Offline keeps the rates you left with: the ×1.1 per filled bar lands when you come back, so compare without it.
    const bal = BALANCE as { levelBoost: number };
    const boost = bal.levelBoost;
    bal.levelBoost = 1;
    try {
      const a = automateAll(newGame(1, 0));
      a.stats.produced.kitchen = D(5e6); // Communications open
      a.depts.comms.gens[1].owned = D(3);
      a.depts.comms.gens[2].owned = D(1);
      // Clone through a save round-trip (keeps Decimal instances).
      const b = deserialize(serialize(a));
      advance(a, 120_000, 10);
      applyOffline(b, 120_000);
      const ta = a.stats.produced.comms.toNumber();
      const tb = b.stats.produced.comms.toNumber();
      expect(Math.abs(ta - tb) / ta).toBeLessThan(0.08);
      // VIS is paid for the work produced offline too.
      expect(
        Math.abs(a.vis.toNumber() - b.vis.toNumber()) / a.vis.toNumber()
      ).toBeLessThan(0.08);
    } finally {
      bal.levelBoost = boost;
    }
  });

  it("caps credited time at 8 hours", () => {
    const s = automateAll(newGame(1, 0));
    const r = applyOffline(s, 24 * 3600_000)!;
    expect(r.capped).toBe(true);
    expect(r.creditedSec).toBe(BALANCE.offlineCapHours * 3600);
    const s2 = automateAll(newGame(1, 0));
    applyOffline(s2, BALANCE.offlineCapHours * 3600_000);
    expect(s.vis.toNumber()).toBeCloseTo(s2.vis.toNumber(), 3);
  });

  it("CV levels boost offline production too", () => {
    const plain = automateAll(newGame(1, 0));
    applyOffline(plain, 3600_000);
    const withCv = automateAll(newGame(1, 0));
    withCv.cvs["kitchen:0"] = { level: 2, cards: 1 };
    applyOffline(withCv, 3600_000);
    expect(
      withCv.stats.produced.kitchen.toNumber() /
        plain.stats.produced.kitchen.toNumber()
    ).toBeCloseTo(2, 3);
  });

  it("VIS keeps flowing per second while away", () => {
    const s = automateAll(newGame(1, 0));
    s.depts.comms.vision = 2; // +2 VIS/s
    const r = applyOffline(s, 600_000)!;
    expect(r.visGained.toNumber()).toBeCloseTo(
      600 * (BALANCE.visBasePerSec + 2),
      3
    );
  });

  it("ignores clock rollback and restores morale", () => {
    const s = automateAll(newGame(1, 0));
    s.morale = 20;
    expect(applyOffline(s, -5_000_000)).toBeNull();
    expect(s.stats.produced.kitchen.toNumber()).toBe(0);
    applyOffline(s, 120_000);
    expect(s.morale).toBe(100);
  });

  it("reports the VIS earned while away", () => {
    const s = automateAll(newGame(1, 0));
    const r = applyOffline(s, 3600_000)!;
    expect(r.visGained.toNumber()).toBeGreaterThan(0);
    expect(r.visGained.toNumber()).toBeCloseTo(
      s.vis.toNumber() - BALANCE.startVis,
      3
    );
  });
});

describe("save / load", () => {
  it("round-trips the full state including big numbers", () => {
    const s = newGame(7, 1000);
    s.vis = D("1.5e400");
    s.cards.excel = { level: 2, dupes: 3, benched: true };
    advance(s, 5000);
    const back = deserialize(serialize(s));
    expect(back.vis.eq(s.vis)).toBe(true);
    expect(back.cards.excel).toEqual(s.cards.excel);
    expect(back.stats.produced.kitchen.eq(s.stats.produced.kitchen)).toBe(true);
    expect(back.rng.s).toBe(s.rng.s);
    expect(back.version).toBe(SAVE_VERSION);
  });

  /** Old (v2) layout: departments had a work stock and presenting existed. */
  function v2Save() {
    const raw = JSON.parse(serialize(newGame(3, 0)));
    raw.version = 2;
    for (const d of Object.values<Record<string, unknown>>(raw.depts)) {
      d.resource = { $d: "1000" };
      d.presentCooldown = 0;
      d.assistantTimer = 10;
    }
    delete raw.stats.taps;
    delete raw.stats.bestVisRate;
    raw.stats.presents = {
      kitchen: 1,
      comms: 2,
      controlling: 0,
      strategy: 0,
      meetings: 0,
    };
    raw.stats.bestPresent = { $d: "50" };
    delete raw.life.taps;
    raw.life.presents = 7;
    raw.settings.assistant = true;
    return raw;
  }

  it("migrates a v2 save: leftover stock is paid out, presents become taps", () => {
    const migrated = migrate(v2Save());
    expect(migrated.version).toBe(SAVE_VERSION);
    expect(migrated.depts.comms.resource).toEqual({ $d: "0" }); // v4 starts a fresh work stock
    expect(migrated.depts.comms.vision).toBe(0);
    expect(migrated.cvs).toEqual({});
    expect(migrated.settings.assistant).toBeUndefined();
    expect(migrated.life.taps).toBe(7);
    const loaded = deserialize(JSON.stringify(v2Save()));
    expect(loaded.vis.toNumber()).toBeCloseTo(
      BALANCE.startVis + 5 * 1000 * 0.1
    );
    expect(loaded.stats.taps.comms).toBe(0);
  });

  it("migrates a v1 save all the way", () => {
    const v1 = v2Save();
    v1.version = 1;
    delete v1.flags;
    v1.stats.presents = 12;
    const loaded = deserialize(JSON.stringify(v1));
    expect(loaded.version).toBe(SAVE_VERSION);
    expect(loaded.flags).toEqual({});
  });

  it("has a migration for every older version", () => {
    for (let v = 1; v < SAVE_VERSION; v++)
      expect(MIGRATIONS[v]).toBeTypeOf("function");
  });

  it("rejects saves from the future and garbage", () => {
    expect(() => migrate({ version: SAVE_VERSION + 1 })).toThrow();
    expect(() => deserialize("not json")).toThrow();
  });
});

describe("backup files", () => {
  it("round-trips progress through a backup file", () => {
    const s = newGame(9, 0);
    s.vis = D("4.2e30");
    s.rank = 3;
    const file = JSON.stringify({
      app: "synergy",
      exportedAt: "2026-11-28T00:00:00Z",
      save: serialize(s),
    });
    const back = parseBackup(file);
    expect(back.rank).toBe(3);
    expect(back.vis.eq(s.vis)).toBe(true);
  });

  it("rejects files that are not SYNERGY! backups", () => {
    expect(() => parseBackup("hello")).toThrow("not-json");
    expect(() => parseBackup('{"app":"other","save":"{}"}')).toThrow(
      "not-synergy"
    );
  });
});
