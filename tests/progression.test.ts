import { describe, expect, it } from 'vitest';
import { OKRS, OKR_EXTRA, okrsRequired } from '../src/content/okrs';
import { FOLDER_CVS, FOLDER_INSIGHTS, folderInsightScale } from '../src/content/folders';
import {
  D,
  activeOkrs,
  addCvCard,
  applyOffline,
  checkOkrs,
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
  it('6 KPIs a year (8 from year 10, 12 from year 25...), always with spares so three stay open', () => {
    for (let r = 0; r < OKRS.length; r++) expect(okrsRequired(r, 1)).toBe(Math.min(6, OKRS[r].length - OKR_EXTRA));
    expect(okrsRequired(11, 10)).toBe(8);
    expect(okrsRequired(11, 25)).toBe(12);
    const s = newGame(1, 0);
    for (let i = 0; i < okrsRequired(0, 1); i++) {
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
    s.insights = 50;
    expect(upgradeCv(s, 'kitchen:vis')).toBe(true);
    expect(visPerSec(s, computeMods(s)).toNumber()).toBeCloseTo(before + 4);
  });
});

describe('KPI folders', () => {
  it('exactly one gold folder among the 6 KPIs of a year, gold ones are richer', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = newGame(seed, 0);
      const kinds: string[] = [];
      for (let i = 0; i < okrsRequired(0, 1); i++) {
        const o = activeOkrs(s)[i % 3];
        s.okrDone.push(o.id);
        checkOkrs(s);
        expect(s.folders[o.id]).toBeDefined();
        const letter = claimOkr(s, o.id)!;
        kinds.push(letter.folder);
        expect(letter.cvs).toHaveLength(FOLDER_CVS[letter.folder]);
        const [lo, hi] = FOLDER_INSIGHTS[letter.folder];
        expect(letter.insights).toBeGreaterThanOrEqual(lo);
        expect(letter.insights).toBeLessThanOrEqual(hi);
      }
      expect(kinds.filter((k) => k === 'gold')).toHaveLength(1);
    }
  });

  it('folder Insights grow after 8 years', () => {
    expect(folderInsightScale(8)).toBe(1);
    expect(folderInsightScale(9)).toBe(1.5);
    expect(folderInsightScale(14)).toBeCloseTo(2.25);
  });

  it('CV upgrades also cost Insights: 50, 100, 200 ...', () => {
    const s = newGame(1, 0);
    addCvCard(s, 'kitchen:0', 6);
    expect(upgradeCv(s, 'kitchen:0')).toBe(false);
    s.insights = 160;
    expect(upgradeCv(s, 'kitchen:0')).toBe(true);
    expect(s.insights).toBe(110);
    expect(upgradeCv(s, 'kitchen:0')).toBe(true); // 4 cards + 100 Insights
    expect(s.insights).toBe(10);
  });

  it('at CEO the review starts a new year without leaving the top rank', () => {
    const s = newGame(1, 0);
    s.rank = 11;
    s.years = 12;
    s.reviewReady = true;
    expect(promote(s)).toBe(true);
    expect(s.rank).toBe(11);
    expect(s.years).toBe(13);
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
