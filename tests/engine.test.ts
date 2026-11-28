import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/content/balance';
import { DEPARTMENTS } from '../src/content/departments';
import { OKRS } from '../src/content/okrs';
import {
  D,
  advance,
  assistantReserve,
  buy,
  claimOkr,
  computeMods,
  cycleSec,
  jobHop,
  jobHopEndorsements,
  maxAffordable,
  newGame,
  present,
  presentValue,
  promote,
  rankMultiplier,
  stepProduction,
  tick,
  unitCost,
  upgradeGen,
  type GameState,
} from '../src/engine';

const fresh = (): GameState => newGame(42, 0);

describe('production', () => {
  it('tier 1 pays out once per cycle', () => {
    const s = fresh();
    const mods = computeMods(s);
    stepProduction(s, mods, 1.1);
    expect(s.depts.kitchen.resource.toNumber()).toBe(0);
    stepProduction(s, mods, 0.1);
    expect(s.depts.kitchen.resource.toNumber()).toBeCloseTo(DEPARTMENTS.kitchen.tiers[0].output, 6);
    expect(s.depts.comms.resource.toNumber()).toBeCloseTo(DEPARTMENTS.comms.tiers[0].output, 6);
  });

  it('pays multiple cycles in a large step', () => {
    const s = fresh();
    stepProduction(s, computeMods(s), 12); // 10 cycles of 1.2 s
    expect(s.depts.kitchen.resource.toNumber()).toBeCloseTo(10, 6);
  });

  it('tier k produces units of tier k-1 (chain)', () => {
    const s = fresh();
    s.depts.comms.gens[1].owned = D(2); // 2 Seniors, 1 Junior/cycle each
    s.depts.comms.gens[2].owned = D(1); // 1 Team Lead
    const mods = computeMods(s);
    stepProduction(s, mods, BALANCE.cycleSec[1]);
    expect(s.depts.comms.gens[0].owned.toNumber()).toBe(1 + 2);
    stepProduction(s, mods, BALANCE.cycleSec[2] - BALANCE.cycleSec[1]);
    // Team lead cycle finished: +1 Senior; Seniors cycled again: +2 Juniors
    expect(s.depts.comms.gens[1].owned.toNumber()).toBe(3);
    expect(s.depts.comms.gens[0].owned.toNumber()).toBe(5);
  });

  it('locked departments do not produce', () => {
    const s = fresh();
    s.depts.strategy.gens[0].owned = D(10);
    stepProduction(s, computeMods(s), 10);
    expect(s.depts.strategy.resource.toNumber()).toBe(0);
  });

  it('speed buffs shorten the cycle', () => {
    const s = fresh();
    const mods = computeMods(s);
    mods.speed.kitchen = 4;
    expect(cycleSec('kitchen', 0, mods)).toBeCloseTo(0.3);
  });
});

describe('hiring and costs', () => {
  it('costs are flat per unit and grow ~x30 per tier', () => {
    const t = DEPARTMENTS.comms.tiers;
    expect(t[1].costVis / t[0].costVis).toBe(30);
    expect(t[3].costVis / t[2].costVis).toBe(30);
    const s = fresh();
    s.vis = D(1000);
    const mods = computeMods(s);
    const c1 = unitCost('kitchen', 0, mods).vis.toNumber();
    buy(s, 'kitchen', 0, 10, mods);
    expect(unitCost('kitchen', 0, mods).vis.toNumber()).toBe(c1);
    expect(s.vis.toNumber()).toBe(1000 - 10 * c1);
  });

  it('cross-department costs consume the other resource', () => {
    const s = fresh();
    const mods = computeMods(s);
    const c = unitCost('comms', 3, mods); // Manager: VIS + Coffee
    expect(c.cross?.dept).toBe('kitchen');
    s.vis = c.vis.mul(5);
    expect(maxAffordable(s, 'comms', 3, mods).toNumber()).toBe(0); // no coffee
    s.depts.kitchen.resource = c.cross!.amount.mul(2);
    expect(maxAffordable(s, 'comms', 3, mods).toNumber()).toBe(2);
    expect(buy(s, 'comms', 3, 'max', mods).toNumber()).toBe(2);
    expect(s.depts.kitchen.resource.toNumber()).toBe(0);
    expect(s.vis.toNumber()).toBeCloseTo(c.vis.mul(3).toNumber());
  });

  it('buy max and x10 respect affordability', () => {
    const s = fresh();
    s.vis = D(15 * 7 + 3);
    const mods = computeMods(s);
    expect(buy(s, 'kitchen', 0, 10, mods).toNumber()).toBe(7);
    expect(buy(s, 'kitchen', 0, 1, mods).toNumber()).toBe(0);
  });

  it('rank-locked tier 5 cannot be bought', () => {
    const s = fresh();
    s.vis = D('1e30');
    s.depts.meetings.resource = D('1e30');
    expect(maxAffordable(s, 'kitchen', 4, computeMods(s)).toNumber()).toBe(0);
  });

  it('insights upgrades raise output by 10% per level', () => {
    const s = fresh();
    s.insights = 1000;
    expect(upgradeGen(s, 'kitchen', 0)).toBe(true);
    stepProduction(s, computeMods(s), 1.2);
    expect(s.depts.kitchen.resource.toNumber()).toBeCloseTo(1.1, 6);
  });
});

describe('presenting work', () => {
  it('follows floor(k * stock^0.6 * rankMult * buffs)', () => {
    const s = fresh();
    const mods = computeMods(s);
    const k = DEPARTMENTS.comms.presentK;
    expect(presentValue(D(1000), 'comms', mods).toNumber()).toBe(Math.floor(k * Math.pow(1000, 0.6)));
    s.rank = 2;
    const m2 = computeMods(s);
    expect(presentValue(D(1000), 'comms', m2).toNumber()).toBe(Math.floor(k * Math.pow(1000, 0.6) * rankMultiplier(2)));
  });

  it('consumes stock, grants VIS and starts a 3 s cooldown', () => {
    const s = fresh();
    s.depts.comms.resource = D(500);
    const mods = computeMods(s);
    const before = s.vis.toNumber();
    const gain = present(s, 'comms', mods).toNumber();
    expect(gain).toBeGreaterThan(0);
    expect(s.vis.toNumber()).toBe(before + gain);
    expect(s.depts.comms.resource.toNumber()).toBe(0);
    s.depts.comms.resource = D(500);
    expect(present(s, 'comms', mods).toNumber()).toBe(0); // cooldown
    advance(s, 3000);
    expect(present(s, 'comms', computeMods(s)).toNumber()).toBeGreaterThan(0);
  });

  it('assistant keeps a reserve for cross-department hires the player is about to buy', () => {
    const s = fresh();
    s.rank = 1;
    s.depts.comms.gens[2].owned = D(1); // owns a Team Lead, so a Manager (needs Coffee) is next
    s.depts.kitchen.resource = D(1e6);
    const mods = computeMods(s);
    const keep = assistantReserve(s, 'kitchen', mods);
    expect(keep.toNumber()).toBe(DEPARTMENTS.comms.tiers[3].cross!.amount * BALANCE.assistantReserveUnits);
    present(s, 'kitchen', mods, undefined, true, false, keep);
    expect(s.depts.kitchen.resource.toNumber()).toBe(keep.toNumber());
    // No reserve while nobody is close to needing the resource.
    expect(assistantReserve(fresh(), 'kitchen', computeMods(fresh())).toNumber()).toBe(0);
  });

  it('executive assistant auto-presents after promotion', () => {
    const s = fresh();
    s.rank = 1;
    advance(s, 20_000);
    expect(s.stats.presents.comms).toBeGreaterThan(0);
  });
});

function completeRank(s: GameState) {
  for (const o of OKRS[s.rank]) {
    if (!s.okrDone.includes(o.id)) s.okrDone.push(o.id);
  }
  for (let i = 0; i < OKRS[s.rank].length; i++) {
    const id = OKRS[s.rank].find((o) => !s.okrClaimed.includes(o.id))!.id;
    expect(claimOkr(s, id)).toBe(true);
  }
}

describe('OKRs and promotion', () => {
  it('only 3 OKRs are active and claimable in order', () => {
    const s = fresh();
    const last = OKRS[0][OKRS[0].length - 1];
    s.okrDone.push(last.id);
    expect(claimOkr(s, last.id)).toBe(false);
  });

  it('OKRs complete from stats and grant rewards when claimed', () => {
    const s = fresh();
    s.vis = D(10_000);
    const mods = computeMods(s);
    buy(s, 'kitchen', 0, 10, mods);
    tick(s, 100);
    expect(s.okrDone).toContain('r0_0'); // hire 5 interns
    const before = s.insights;
    expect(claimOkr(s, 'r0_0')).toBe(true);
    expect(s.insights).toBe(before + OKRS[0][0].reward.insights);
  });

  it('promotion resets departments but keeps coworkers, insights, stock options', () => {
    const s = fresh();
    s.vis = D(1e6);
    buy(s, 'comms', 1, 10, computeMods(s));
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
    const s = fresh();
    expect(promote(s)).toBe(false);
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
    const mods = computeMods(s);
    expect(mods.prod.kitchen).toBeCloseTo(1 + 0.05 * gain);
  });
});
