import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/content/balance';
import { DEPARTMENTS } from '../src/content/departments';
import { OKRS } from '../src/content/okrs';
import {
  D,
  advance,
  bulkCost,
  buy,
  claimOkr,
  computeMods,
  cycleSec,
  deptVisPerSec,
  jobHop,
  jobHopEndorsements,
  maxAffordable,
  newGame,
  promote,
  rankMultiplier,
  stepProduction,
  tapGenerator,
  tick,
  unitCost,
  upgradeGen,
  type GameState,
} from '../src/engine';

const fresh = (): GameState => newGame(42, 0);
const kitchenVis = DEPARTMENTS.kitchen.visPerUnit;
const commsVis = DEPARTMENTS.comms.visPerUnit;

describe('production', () => {
  it('tier 1 pays VIS automatically once per cycle', () => {
    const s = fresh();
    const mods = computeMods(s);
    const start = s.vis.toNumber();
    stepProduction(s, mods, 1.1);
    expect(s.vis.toNumber()).toBe(start);
    stepProduction(s, mods, 0.1);
    const expected = DEPARTMENTS.kitchen.tiers[0].output * kitchenVis + DEPARTMENTS.comms.tiers[0].output * commsVis;
    expect(s.vis.toNumber()).toBeCloseTo(start + expected, 6);
    expect(s.stats.produced.comms.toNumber()).toBeCloseTo(DEPARTMENTS.comms.tiers[0].output, 6);
    expect(s.stats.visEarned.toNumber()).toBeCloseTo(expected, 6);
  });

  it('pays multiple cycles in a large step', () => {
    const s = fresh();
    stepProduction(s, computeMods(s), 12); // 10 cycles of 1.2 s
    expect(s.stats.produced.kitchen.toNumber()).toBeCloseTo(10, 6);
  });

  it('VIS income scales with the rank multiplier', () => {
    const s = fresh();
    const r0 = deptVisPerSec(s, 'comms', computeMods(s)).toNumber();
    s.rank = 2;
    expect(deptVisPerSec(s, 'comms', computeMods(s)).toNumber()).toBeCloseTo(r0 * rankMultiplier(2));
  });

  it('tier k produces units of tier k-1 (chain)', () => {
    const s = fresh();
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
  it('only tier 1 costs VIS; each unit bought raises the next price', () => {
    const t = DEPARTMENTS.comms.tiers;
    expect(t[0].costVis).toBeGreaterThan(0);
    expect(t.slice(1).every((x) => x.costVis === 0)).toBe(true);
    const s = fresh();
    s.vis = D(10_000);
    const mods = computeMods(s);
    const c1 = unitCost('kitchen', 0, mods, s).vis.toNumber();
    const g = BALANCE.costGrowth[0];
    const expected = (c1 * (Math.pow(g, 10) - 1)) / (g - 1);
    expect(bulkCost(s, 'kitchen', 0, D(10), mods).toNumber()).toBeCloseTo(expected, 6);
    buy(s, 'kitchen', 0, 10, mods);
    expect(s.vis.toNumber()).toBeCloseTo(10_000 - expected, 6);
    expect(unitCost('kitchen', 0, mods, s).vis.toNumber()).toBeCloseTo(c1 * Math.pow(g, 10), 6);
  });

  it('units made by the tier above do not raise the price', () => {
    const s = fresh();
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

  it('tier 2+ costs only units of the tier below, no VIS', () => {
    const t = DEPARTMENTS.comms.tiers;
    expect(t.map((x) => x.costPrev)).toEqual([...BALANCE.prevTierCost]);
    const s = fresh();
    const mods = computeMods(s);
    s.vis = D(0); // no VIS at all
    s.depts.comms.gens[0].owned = D(25); // 25 Juniors
    const g = BALANCE.costGrowth[1];
    // Senior #1 costs 10 Juniors, Senior #2 costs 10 × g.
    expect(maxAffordable(s, 'comms', 1, mods).toNumber()).toBe(2);
    expect(buy(s, 'comms', 1, 'max', mods).toNumber()).toBe(2);
    expect(s.vis.toNumber()).toBe(0);
    expect(s.depts.comms.gens[0].owned.toNumber()).toBeCloseTo(25 - 10 - 10 * g, 6);
    expect(s.depts.comms.gens[1].owned.toNumber()).toBe(2);
    expect(unitCost('comms', 1, mods, s).prev.toNumber()).toBeCloseTo(10 * g * g, 6);
    expect(maxAffordable(s, 'comms', 2, mods).toNumber()).toBe(0); // Team Lead needs 20 Seniors
  });

  it('x10 buys fewer when that is all you can afford', () => {
    const s = fresh();
    const mods = computeMods(s);
    s.vis = bulkCost(s, 'kitchen', 0, D(7), mods).add(1);
    expect(buy(s, 'kitchen', 0, 10, mods).toNumber()).toBe(7);
    expect(buy(s, 'kitchen', 0, 1, mods).toNumber()).toBe(0);
  });

  it('rank-locked tier 5 cannot be bought', () => {
    const s = fresh();
    s.vis = D('1e30');
    s.depts.kitchen.gens[3].owned = D(1e6);
    expect(maxAffordable(s, 'kitchen', 4, computeMods(s)).toNumber()).toBe(0);
  });

  it('insights upgrades raise output by 10% per level', () => {
    const s = fresh();
    s.insights = 1000;
    expect(upgradeGen(s, 'kitchen', 0)).toBe(true);
    stepProduction(s, computeMods(s), 1.2);
    expect(s.stats.produced.kitchen.toNumber()).toBeCloseTo(1.1, 6);
  });
});

function completeRank(s: GameState) {
  for (const o of OKRS[s.rank]) if (!s.okrDone.includes(o.id)) s.okrDone.push(o.id);
  for (let i = 0; i < OKRS[s.rank].length; i++) {
    const id = OKRS[s.rank].find((o) => !s.okrClaimed.includes(o.id))!.id;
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

  it('OKRs complete from stats; the letter grants Insights and coworker CVs', () => {
    const s = fresh();
    s.vis = D(100_000);
    const mods = computeMods(s);
    buy(s, 'kitchen', 0, 'max', mods);
    tick(s, 100);
    expect(s.okrDone).toContain('r0_0'); // hire N interns
    const before = s.insights;
    const letter = claimOkr(s, 'r0_0')!;
    expect(s.insights).toBe(before + OKRS[0][0].reward.insights);
    expect(letter.cards.length).toBe(BALANCE.letterCards);
    expect(s.cards[letter.cards[0].id].level).toBeGreaterThanOrEqual(1);
  });

  it('OKRs that reward a pack put a whole pack in the letter', () => {
    const s = fresh();
    const withPack = OKRS[0].findIndex((o) => o.reward.packs);
    for (let i = 0; i <= withPack; i++) s.okrDone.push(OKRS[0][i].id);
    let letter = null;
    for (let i = 0; i <= withPack; i++) letter = claimOkr(s, OKRS[0][i].id);
    expect(letter!.cards.length).toBe(BALANCE.letterCards + BALANCE.packSize);
  });

  it('promotion resets departments but keeps coworkers, insights, stock options', () => {
    const s = fresh();
    s.vis = D(1e6);
    s.depts.comms.gens[0].owned = D(100);
    buy(s, 'comms', 1, D(5), computeMods(s));
    s.cards.excel = { level: 3, dupes: 1, benched: false };
    s.endorsements = 2;
    completeRank(s);
    expect(s.reviewReady).toBe(true);
    const insights = s.insights;
    const so = s.stockOptions;
    expect(promote(s)).toBe(true);
    expect(s.rank).toBe(1);
    expect(s.vis.toNumber()).toBe(BALANCE.startVis);
    expect(s.depts.comms.gens[1].owned.toNumber()).toBe(0);
    expect(s.depts.comms.gens[0].owned.toNumber()).toBe(1);
    expect(s.cards.excel.level).toBe(3);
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
    advance(s, 500);
    expect(s.stats.bestVisRate.toNumber()).toBeCloseTo(deptVisPerSec(s, 'kitchen', computeMods(s)).add(deptVisPerSec(s, 'comms', computeMods(s))).toNumber());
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
