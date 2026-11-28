import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/content/balance';
import { COWORKERS, COWORKER_BY_ID } from '../src/content/coworkers';
import {
  activateAutomation,
  advance,
  automationStatus,
  chooseEvent,
  computeMods,
  createRng,
  dupesNeeded,
  headhunt,
  newGame,
  openPack,
  toggleBench,
  upgradeCard,
  drawCard,
} from '../src/engine';

describe('coworker packs', () => {
  it('has ~24 cards across four rarities', () => {
    expect(COWORKERS.length).toBe(24);
    expect(new Set(COWORKERS.map((c) => c.rarity)).size).toBe(4);
  });

  it('drop rates match the published odds (seeded statistical test)', () => {
    const s = newGame(12345, 0);
    const counts = { free: 0, full: 0, key: 0, nephew: 0 };
    const N = 100_000;
    for (let i = 0; i < N; i++) counts[COWORKER_BY_ID[drawCard(s)].rarity] += 1;
    for (const [r, pct] of Object.entries(BALANCE.dropRates)) {
      const observed = (counts[r as keyof typeof counts] / N) * 100;
      // 4 standard deviations of a binomial proportion
      const sd = Math.sqrt((pct / 100) * (1 - pct / 100) / N) * 100;
      expect(Math.abs(observed - pct)).toBeLessThan(4 * sd + 0.01);
    }
  });

  it('is deterministic for a given seed', () => {
    const a = newGame(99, 0);
    const b = newGame(99, 0);
    a.packs = b.packs = 3;
    expect(openPack(a)).toEqual(openPack(b));
    a.rng = createRng(5);
    b.rng = createRng(5);
    expect(openPack(a)).toEqual(openPack(b));
  });

  it('uses free packs first, then stock options', () => {
    const s = newGame(1, 0);
    s.packs = 1;
    s.stockOptions = BALANCE.packStockOptionCost;
    expect(openPack(s)).toHaveLength(BALANCE.packSize);
    expect(s.packs).toBe(0);
    expect(openPack(s)).not.toBeNull();
    expect(s.stockOptions).toBe(0);
    expect(openPack(s)).toBeNull();
    expect(s.stats.packsOpened).toBe(2);
  });

  it('headhunt spends insights for a specific card; dupes level it up', () => {
    const s = newGame(1, 0);
    s.insights = 10_000;
    expect(headhunt(s, 'excel')).toBe(true);
    expect(s.cards.excel.level).toBe(1);
    const need = dupesNeeded('excel', 1);
    for (let i = 0; i < need; i++) headhunt(s, 'excel');
    expect(s.cards.excel.dupes).toBe(need);
    expect(upgradeCard(s, 'excel')).toBe(true);
    expect(s.cards.excel.level).toBe(2);
    expect(s.cards.excel.dupes).toBe(0);
  });
});

describe('card effects', () => {
  it('buffs and trade-offs are applied in the engine', () => {
    const s = newGame(1, 0);
    s.cards.consultant = { level: 1, dupes: 0, benched: false };
    let m = computeMods(s);
    expect(m.prod.strategy).toBeCloseTo(3);
    expect(m.prod.kitchen).toBeCloseTo(0.8);
    s.cards.consultant.level = 3; // positive scales, debuff stays
    m = computeMods(s);
    expect(m.prod.strategy).toBeCloseTo(1 + 2 * 1.5);
    expect(m.prod.kitchen).toBeCloseTo(0.8);
  });

  it('agile coach doubles meeting VIS but slows meetings', () => {
    const s = newGame(1, 0);
    s.cards.agile = { level: 1, dupes: 0, benched: false };
    const m = computeMods(s);
    expect(m.vis.meetings).toBeCloseTo(2);
    expect(m.speed.meetings).toBeCloseTo(0.5);
  });

  it('benched cards do nothing, the nephew cannot be benched', () => {
    const s = newGame(1, 0);
    s.cards.excel = { level: 1, dupes: 0, benched: false };
    s.cards.nephew = { level: 1, dupes: 0, benched: false };
    toggleBench(s, 'excel');
    expect(toggleBench(s, 'nephew')).toBe(false);
    const m = computeMods(s);
    expect(m.prod.controlling).toBeCloseTo(1);
    expect(m.vis.comms).toBeCloseTo(4);
  });

  it('python intern automates a department, then leaves for a while', () => {
    const s = newGame(1, 0);
    s.rank = 1;
    s.settings.assistant = false;
    s.cards.python = { level: 1, dupes: 0, benched: false };
    s.depts.controlling.gens[0].owned.add(0);
    s.depts.controlling.gens[0].owned = s.depts.controlling.gens[0].owned.add(5);
    expect(activateAutomation(s, 'python')).toBe(true);
    expect(automationStatus(s, 'python')).toBe('active');
    advance(s, 30_000, 100);
    expect(s.stats.presents.controlling).toBeGreaterThan(3);
    advance(s, 15 * 60_000, 1000);
    expect(automationStatus(s, 'python')).toBe('away');
    expect(computeMods(s).automated.controlling).toBe(false);
  });

  it('discounts are capped', () => {
    const s = newGame(1, 0);
    s.cards.micromanager = { level: 20, dupes: 0, benched: false };
    s.cards.party = { level: 20, dupes: 0, benched: false };
    expect(computeMods(s).cost.kitchen).toBeGreaterThanOrEqual(0.25);
  });
});

describe('office events', () => {
  it('spawn every 3-5 minutes and can be answered', () => {
    const s = newGame(3, 0);
    advance(s, BALANCE.eventMinGapSec * 1000 + 1000, 1000);
    expect(s.event).not.toBeNull();
    const id = s.event!.id;
    const choice = id === 'uselessMeeting' ? 'cancel' : id === 'replyAllStorm' ? 'mute' : 'sprint';
    expect(chooseEvent(s, choice, computeMods(s))).toBe(true);
    expect(s.event).toBeNull();
    expect(s.stats.events).toBe(1);
  });

  it('reply-all storm triples emails and halves VIS unless muted', () => {
    const s = newGame(3, 0);
    s.buffs.push({ prodMult: 3, dept: 'comms', visMult: 0.5, durationSec: 30, source: 'replyAllStorm', until: 30_000 });
    s.event = { id: 'replyAllStorm', expires: 20_000 };
    let m = computeMods(s);
    expect(m.prod.comms).toBeCloseTo(3);
    expect(m.prod.kitchen).toBeCloseTo(1);
    expect(m.vis.kitchen).toBeCloseTo(0.5);
    chooseEvent(s, 'mute', m);
    m = computeMods(s);
    expect(m.prod.comms).toBeCloseTo(1);
  });

  it('"Let\'s Take This Offline" auto-cancels useless meetings', () => {
    const s = newGame(3, 0);
    s.cards.offline = { level: 1, dupes: 0, benched: false };
    let sawMeeting = false;
    for (let i = 0; i < 30; i++) {
      advance(s, BALANCE.eventMaxGapSec * 1000 + 1000, 1000);
      if (s.event?.id === 'uselessMeeting') sawMeeting = true;
      if (s.event) chooseEvent(s, s.event.id === 'replyAllStorm' ? 'mute' : 'sprint', computeMods(s));
    }
    expect(sawMeeting).toBe(false);
    expect(s.stats.events).toBeGreaterThan(10);
  });
});
