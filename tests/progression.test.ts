import { describe, expect, it } from 'vitest';
import { OKRS, OKR_EXTRA, okrsRequired } from '../src/content/okrs';
import {
  D,
  activeOkrs,
  addCvCard,
  applyOffline,
  claimOkr,
  computeMods,
  deserialize,
  isDeptUnlocked,
  migrate,
  newGame,
  promote,
  serialize,
  upgradeCv,
  visPerSec,
} from '../src/engine';

describe('departments open by production', () => {
  it('the game starts with the Kitchen only; 5M Coffee opens Communications, 1B Emails Controlling', () => {
    const s = newGame(1, 0);
    expect(isDeptUnlocked(s, 'kitchen')).toBe(true);
    expect(isDeptUnlocked(s, 'comms')).toBe(false);
    s.stats.produced.kitchen = D(4.99e6);
    expect(isDeptUnlocked(s, 'comms')).toBe(false);
    s.stats.produced.kitchen = D(5e6);
    expect(isDeptUnlocked(s, 'comms')).toBe(true);
    expect(isDeptUnlocked(s, 'controlling')).toBe(false);
    s.stats.produced.comms = D(1e9);
    expect(isDeptUnlocked(s, 'controlling')).toBe(true);
    expect(isDeptUnlocked(s, 'strategy')).toBe(false);
  });

  it('a department can open while you are away and starts working from then on', () => {
    const s = newGame(1, 0);
    s.stats.produced.kitchen = D(4.9e6);
    s.depts.kitchen.gens[0].owned = D(1000); // ~833 coffee/s: crosses 5M after ~2 minutes
    applyOffline(s, 3600_000);
    expect(isDeptUnlocked(s, 'comms')).toBe(true);
    expect(s.stats.produced.comms.toNumber()).toBeGreaterThan(0);
  });

  it('every promotion starts a new year with the Kitchen only', () => {
    const s = newGame(1, 0);
    s.stats.produced.kitchen = D(1e7);
    s.reviewReady = true;
    expect(promote(s)).toBe(true);
    expect(s.years).toBe(2);
    expect(isDeptUnlocked(s, 'comms')).toBe(false);
  });
});

describe('objectives', () => {
  it('every rank has two spare objectives, so three stay open until the review', () => {
    for (let r = 0; r < OKRS.length; r++) expect(okrsRequired(r)).toBe(OKRS[r].length - OKR_EXTRA);
    const s = newGame(1, 0);
    for (let i = 0; i < okrsRequired(0); i++) {
      expect(activeOkrs(s)).toHaveLength(3);
      const o = activeOkrs(s)[0];
      s.okrDone.push(o.id);
      expect(claimOkr(s, o.id)).not.toBeNull();
    }
    expect(s.reviewReady).toBe(true);
    expect(activeOkrs(s)).toHaveLength(0);
  });

  it('only uses the three objective types: collect, produce, upgrade CVs', () => {
    for (const o of OKRS.flat()) expect(['own', 'produce', 'genUpgrades']).toContain(o.goal.type);
  });
});

describe('Vision manager CV', () => {
  it('doubles that category Vision per level', () => {
    const s = newGame(1, 0);
    s.depts.kitchen.vision = 3; // +4 VIS/s
    const before = visPerSec(s, computeMods(s)).toNumber();
    addCvCard(s, 'kitchen:vis', 2);
    expect(upgradeCv(s, 'kitchen:vis')).toBe(true);
    expect(visPerSec(s, computeMods(s)).toNumber()).toBeCloseTo(before + 4);
  });
});

describe('save v5', () => {
  it('years in the corporation survive a save and are derived for old saves', () => {
    const s = newGame(1, 0);
    s.years = 7;
    expect(deserialize(serialize(s)).years).toBe(7);
    const raw = JSON.parse(serialize(newGame(1, 0)));
    raw.version = 4;
    delete raw.years;
    raw.life.promotions = 3;
    raw.life.jobHops = 1;
    expect(migrate(raw).years).toBe(5);
  });
});
