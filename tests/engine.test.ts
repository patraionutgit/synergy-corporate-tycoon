import { describe, expect, it } from 'vitest';
import { automateAll } from './helpers';
import { BALANCE } from '../src/content/balance';
import { DEPARTMENTS } from '../src/content/departments';
import { OKRS, okrsRequired } from '../src/content/okrs';
import { FOLDER_CVS, FOLDER_INSIGHTS } from '../src/content/folders';
import {
  D,
  advance,
  bulkCost,
  buy,
  claimOkr,
  computeMods,
  cycleSec,
  jobHop,
  jobHopEndorsements,
  maxAffordable,
  outputPerUnit,
  newGame,
  promote,
  yearMultiplier,
  stepProduction,
  tapGenerator,
  tick,
  unitCost,
  upgradeVision,
  visPerSec,
  visionCost,
  upgradeCv,
  addCvCard,
  cvMult,
  type GameState,
} from '../src/engine';

const fresh = (): GameState => automateAll(newGame(42, 0));
/** Fresh game with Communications already open (5M Coffee produced this year). */
const withComms = (): GameState => {
  const s = fresh();
  s.stats.produced.kitchen = D(5e6);
  return s;
};

describe('production', () => {
  it('tier 1 adds work to the department stock once per cycle (no VIS)', () => {
    const s = withComms();
    const mods = computeMods(s);
    stepProduction(s, mods, 1.1);
    expect(s.depts.comms.resource.toNumber()).toBe(0);
    stepProduction(s, mods, 0.1);
    expect(s.depts.comms.resource.toNumber()).toBeCloseTo(DEPARTMENTS.comms.tiers[0].output, 6);
    expect(s.stats.produced.comms.toNumber()).toBeCloseTo(DEPARTMENTS.comms.tiers[0].output, 6);
    expect(s.vis.toNumber()).toBe(BALANCE.startVis);
  });

  it('pays multiple cycles in a large step', () => {
    const s = fresh();
    stepProduction(s, computeMods(s), 12); // 10 cycles of 1.2 s
    expect(s.stats.produced.kitchen.toNumber()).toBeCloseTo(10, 6);
  });

  it('VIS flows every second, starting at 1 per second', () => {
    const s = fresh();
    expect(visPerSec(s, computeMods(s)).toNumber()).toBe(BALANCE.visBasePerSec);
    advance(s, 10_000);
    expect(s.vis.toNumber()).toBeCloseTo(BALANCE.startVis + 10 * BALANCE.visBasePerSec, 6);
    s.years = 3;
    expect(visPerSec(s, computeMods(s)).toNumber()).toBeCloseTo(yearMultiplier(3));
    expect(yearMultiplier(3)).toBeCloseTo(BALANCE.yearMultBase ** 2);
  });

  it('tier k produces units of tier k-1 (chain)', () => {
    const s = withComms();
    s.depts.comms.gens[1].owned = D(2); // 2 Seniors, 1 Junior/cycle each
    s.depts.comms.gens[2].owned = D(1); // 1 Team Lead
    const mods = computeMods(s);
    stepProduction(s, mods, BALANCE.cycleSec[1]);
    expect(s.depts.comms.gens[0].owned.toNumber()).toBe(1 + 2);
    stepProduction(s, mods, BALANCE.cycleSec[2] - BALANCE.cycleSec[1]);
    expect(s.depts.comms.gens[1].owned.toNumber()).toBe(3);
    expect(s.depts.comms.gens[0].owned.toNumber()).toBe(5);
  });

  it('locked departments do not produce', () => {
    const s = fresh();
    s.depts.strategy.gens[0].owned = D(10);
    stepProduction(s, computeMods(s), 10);
    expect(s.stats.produced.strategy.toNumber()).toBe(0);
  });

  it('speed buffs shorten the cycle', () => {
    const s = fresh();
    const mods = computeMods(s);
    mods.speed.kitchen = 4;
    expect(cycleSec('kitchen', 0, mods)).toBeCloseTo(0.3);
  });
});

describe('tapping generators', () => {
  it('a tap skips 1 second of the current cycle', () => {
    const s = fresh();
    const mods = computeMods(s);
    expect(tapGenerator(s, 'kitchen', 0, mods)).toBe(true);
    expect(s.depts.kitchen.gens[0].progress).toBeCloseTo(1 / 1.2);
    stepProduction(s, mods, 0.2); // 1.0 s + 0.2 s = one full 1.2 s cycle
    expect(s.stats.produced.kitchen.toNumber()).toBeCloseTo(1, 6);
    expect(s.stats.taps.kitchen).toBe(1);
  });

  it('cannot tap a generator you do not own', () => {
    const s = fresh();
    expect(tapGenerator(s, 'comms', 2, computeMods(s))).toBe(false);
  });
});

describe('hiring and costs', () => {
  it('VIS per unit: Intern 1, Coordinator 2...; Emails start at 2; the price never grows', () => {
    const s = fresh();
    s.vis = D(100);
    const mods = computeMods(s);
    expect(unitCost('kitchen', 0, mods, s).vis.toNumber()).toBe(1);
    expect(bulkCost(s, 'kitchen', 0, D(10), mods).toNumber()).toBe(10);
    buy(s, 'kitchen', 0, 10, mods);
    expect(s.vis.toNumber()).toBe(90);
    expect(unitCost('kitchen', 0, mods, s).vis.toNumber()).toBe(1);
    expect(unitCost('kitchen', 1, mods, s).vis.toNumber()).toBe(2);
    expect(unitCost('kitchen', 3, mods, s).vis.toNumber()).toBe(4);
    expect(unitCost('comms', 0, mods, s).vis.toNumber()).toBe(2);
    expect(unitCost('comms', 1, mods, s).vis.toNumber()).toBe(3);
    expect(unitCost('meetings', 0, mods, s).vis.toNumber()).toBe(5);
  });

  it('units made by the tier above do not raise the price', () => {
    const s = withComms();
    const mods = computeMods(s);
    const before = unitCost('comms', 0, mods, s).vis.toNumber();
    s.depts.comms.gens[1].owned = D(5);
    stepProduction(s, mods, 30);
    expect(s.depts.comms.gens[0].owned.toNumber()).toBeGreaterThan(1);
    expect(unitCost('comms', 0, mods, s).vis.toNumber()).toBe(before);
  });

  it('max buy picks the largest affordable amount under growing prices', () => {
    const s = fresh();
    s.vis = D(1e6);
    const mods = computeMods(s);
    const n = maxAffordable(s, 'kitchen', 0, mods);
    expect(bulkCost(s, 'kitchen', 0, n, mods).lte(s.vis)).toBe(true);
    expect(bulkCost(s, 'kitchen', 0, n.add(1), mods).gt(s.vis)).toBe(true);
  });

  it('tier 2+ costs VIS plus units of the tier below', () => {
    const t = DEPARTMENTS.comms.tiers;
    expect(t.map((x) => x.costPrev)).toEqual([...BALANCE.prevTierCost]);
    const s = withComms();
    const mods = computeMods(s);
    s.vis = D(10);
    s.depts.comms.gens[0].owned = D(25); // 25 Juniors
    const g = BALANCE.costGrowth[1];
    // Senior #1 costs 3 VIS + 10 Juniors, Senior #2 costs 3 VIS + 10 × g.
    expect(maxAffordable(s, 'comms', 1, mods).toNumber()).toBe(2);
    expect(buy(s, 'comms', 1, 'max', mods).toNumber()).toBe(2);
    expect(s.vis.toNumber()).toBe(10 - 2 * 3);
    expect(s.depts.comms.gens[0].owned.toNumber()).toBeCloseTo(25 - 10 - 10 * g, 6);
    expect(unitCost('comms', 1, mods, s).prev.toNumber()).toBeCloseTo(10 * g * g, 6);
    s.vis = D(0);
    s.depts.comms.gens[0].owned = D(1000);
    expect(maxAffordable(s, 'comms', 1, mods).toNumber()).toBe(0); // no VIS, no hire
  });

  it('max affordable ends with huge stacks of the tier below (no endless float guard)', () => {
    const s = withComms();
    const mods = computeMods(s);
    s.vis = D('1e40');
    for (const owned of ['1e19', '1e25', '3.7e33', '1e60']) {
      s.depts.comms.gens[0].owned = D(owned);
      const n = maxAffordable(s, 'comms', 1, mods);
      expect(n.gt(0)).toBe(true);
      expect(bulkCost(s, 'comms', 1, n, mods).lte(s.depts.comms.gens[0].owned)).toBe(true);
    }
  });

  it('x10 buys fewer when that is all you can afford', () => {
    const s = fresh();
    const mods = computeMods(s);
    s.vis = D(7.5);
    expect(buy(s, 'kitchen', 0, 10, mods).toNumber()).toBe(7);
    expect(buy(s, 'kitchen', 0, 1, mods).toNumber()).toBe(0);
  });

  it('rank-locked tier 5 cannot be bought', () => {
    const s = fresh();
    s.vis = D('1e30');
    s.depts.kitchen.gens[3].owned = D(1e6);
    expect(maxAffordable(s, 'kitchen', 4, computeMods(s)).toNumber()).toBe(0);
  });

  it('an employee CV level doubles that generator; a manager CV doubles the whole department', () => {
    const s = fresh();
    s.insights = 1000;
    addCvCard(s, 'kitchen:0', 2);
    expect(upgradeCv(s, 'kitchen:0')).toBe(true);
    expect(cvMult(s, 'kitchen', 0)).toBe(2);
    expect(cvMult(s, 'kitchen', 1)).toBe(1);
    addCvCard(s, 'kitchen:mgr', 2);
    upgradeCv(s, 'kitchen:mgr');
    expect(cvMult(s, 'kitchen', 0)).toBe(4);
    expect(cvMult(s, 'kitchen', 3)).toBe(2);
    expect(cvMult(s, 'comms', 0)).toBe(1);
    // Level 2 Intern: 1 s cycles (was 1.2 s) with 1.67 coffee each; ×2 manager: 3.33 per cycle, paid rounded up as 4.
    expect(cycleSec('kitchen', 0, computeMods(s), s)).toBe(1);
    stepProduction(s, computeMods(s), 6);
    expect(s.depts.kitchen.resource.toNumber()).toBe(24);
  });

  it('employee CV levels halve the cycle down to 1 s, then grow the amount', () => {
    const s = fresh();
    const mods = computeMods(s);
    const steps = [1, 2, 3, 4, 5].map((level) => {
      s.cvs['kitchen:1'] = { level, cards: 1 };
      const sec = cycleSec('kitchen', 1, mods, s);
      return [sec, +(outputPerUnit(s, 'kitchen', 1, mods)).toFixed(2)];
    });
    // Coordinators: 1 per 3 s base.
    expect(steps).toEqual([[3, 1], [2, 1.33], [1, 1.33], [1, 2.67], [1, 5.33]]);
  });
});

function completeRank(s: GameState) {
  const list = OKRS[s.years - 1];
  for (const o of list) if (!s.okrDone.includes(o.id)) s.okrDone.push(o.id);
  for (let i = 0; i < okrsRequired(s.years); i++) {
    const id = list.find((o) => !s.okrClaimed.includes(o.id))!.id;
    expect(claimOkr(s, id)).not.toBeNull();
  }
}

describe('OKRs and promotion', () => {
  it('only 3 OKRs are active and claimable in order', () => {
    const s = fresh();
    const last = OKRS[0][OKRS[0].length - 1];
    s.okrDone.push(last.id);
    expect(claimOkr(s, last.id)).toBeNull();
  });

  it('OKRs complete from stats; the letter grants Insights and CV cards', () => {
    const s = fresh();
    const first = OKRS[0][0]; // year 1 starts with "have N <role>"
    expect(first.goal.type).toBe('own');
    if (first.goal.type === 'own') s.depts[first.goal.dept].gens[first.goal.tier - 1].owned = D(1e6);
    tick(s, 100);
    expect(s.okrDone).toContain(first.id);
    const before = s.insights;
    const letter = claimOkr(s, first.id)!;
    const [lo, hi] = FOLDER_INSIGHTS[letter.folder];
    expect(s.insights - before).toBeGreaterThanOrEqual(lo);
    expect(s.insights - before).toBeLessThanOrEqual(hi);
    expect(letter.cvs.length).toBe(FOLDER_CVS[letter.folder]);
    expect(s.cvs[letter.cvs[0].id].cards).toBeGreaterThanOrEqual(1);
  });

  it('promotion resets departments and Vision but keeps CVs, insights, stock options', () => {
    const s = withComms();
    s.vis = D(1e6);
    s.depts.comms.gens[0].owned = D(100);
    buy(s, 'comms', 1, D(5), computeMods(s));
    s.cvs['comms:0'] = { level: 3, cards: 1 };
    s.depts.kitchen.vision = 4;
    s.endorsements = 2;
    completeRank(s);
    expect(s.reviewReady).toBe(true);
    const insights = s.insights;
    const so = s.stockOptions;
    expect(promote(s)).toBe(true);
    expect(s.years).toBe(2);
    expect(s.rank).toBe(0); // still Intern: Junior Associate starts in year 3
    expect(s.vis.toNumber()).toBe(BALANCE.startVis);
    expect(s.depts.comms.gens[1].owned.toNumber()).toBe(0);
    expect(s.depts.comms.gens[0].owned.toNumber()).toBe(1);
    expect(s.cvs['comms:0'].level).toBe(3);
    expect(s.depts.kitchen.vision).toBe(0);
    expect(s.endorsements).toBe(2);
    expect(s.insights).toBeGreaterThanOrEqual(insights);
    expect(s.stockOptions).toBeGreaterThanOrEqual(so);
    expect(s.okrClaimed).toHaveLength(0);
    expect(s.reviewReady).toBe(false);
  });

  it('cannot promote before all OKRs are claimed', () => {
    expect(promote(fresh())).toBe(false);
  });

  it('tracks the best VIS per second of the rank', () => {
    const s = fresh();
    s.depts.comms.vision = 3;
    advance(s, 500);
    expect(s.stats.bestVisRate.toNumber()).toBe(BALANCE.visBasePerSec + 4);
  });
});

describe('vision', () => {
  it('upgrade costs follow 100, 1K, 100K, 1M, 100M, 1B, ...', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((l) => visionCost(l).toNumber())).toEqual([1e2, 1e3, 1e5, 1e6, 1e8, 1e9, 1e11, 1e12]);
  });

  it('spends the category stock and adds 1, then doubles (1, 2, 4...) VIS per second', () => {
    const s = fresh();
    const mods = computeMods(s);
    expect(upgradeVision(s, 'kitchen')).toBe(false);
    s.depts.kitchen.resource = D(1_150);
    expect(upgradeVision(s, 'kitchen')).toBe(true);
    expect(s.depts.kitchen.resource.toNumber()).toBe(1_050);
    expect(visPerSec(s, mods).toNumber()).toBe(BALANCE.visBasePerSec + 1);
    expect(upgradeVision(s, 'kitchen')).toBe(true);
    expect(s.depts.kitchen.resource.toNumber()).toBe(50);
    expect(visPerSec(s, mods).toNumber()).toBe(BALANCE.visBasePerSec + 2);
    s.depts.kitchen.vision = 4;
    expect(visPerSec(s, mods).toNumber()).toBe(BALANCE.visBasePerSec + 8);
  });

  it('locked departments cannot be upgraded', () => {
    const s = fresh();
    s.depts.strategy.resource = D(1e9);
    expect(upgradeVision(s, 'strategy')).toBe(false);
  });
});

describe('job-hopping', () => {
  it('needs Manager rank and grants endorsements from rank and VIS', () => {
    const s = fresh();
    expect(jobHopEndorsements(s)).toBe(0);
    s.rank = 5;
    s.life.highestRank = 5;
    s.life.careerVis = D(1e10);
    expect(jobHopEndorsements(s)).toBe(BALANCE.endorsementsPerRankAbove);
    s.life.careerVis = D(1e14);
    expect(jobHopEndorsements(s)).toBe(BALANCE.endorsementsPerRankAbove + 4 * BALANCE.endorsementsPerVisDecade);
  });

  it('resets rank and boosts production by 5% per endorsement', () => {
    const s = fresh();
    s.rank = 6;
    s.life.highestRank = 6;
    s.life.careerVis = D(1e12);
    s.cards.nephew = { level: 1, dupes: 0, benched: false };
    const gain = jobHop(s);
    expect(gain).toBeGreaterThan(0);
    expect(s.rank).toBe(0);
    expect(s.endorsements).toBe(gain);
    expect(s.cards.nephew).toBeDefined();
    expect(computeMods(s).prod.kitchen).toBeCloseTo(1 + 0.05 * gain);
  });
});
