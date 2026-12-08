import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/content/balance';
import { CVS, CV_BY_ID, CV_HEADHUNT_COST, CV_LEVEL_NEED, type CvKind } from '../src/content/cvs';
import {
  activateAutomation,
  addCvCard,
  advance,
  automationStatus,
  chooseEvent,
  computeMods as computeModsBase,
  createRng,
  cvDropRates,
  drawCv,
  droppableCvs,
  headhunt,
  newGame,
  openPack,
  toggleBench,
  upgradeCv,
  type GameState,
} from '../src/engine';

// Coworker bonuses are parked in the game; these tests keep their engine working.
const computeMods = (s: GameState) => computeModsBase(s, { coworkers: true });

describe('CV cards', () => {
  it('one employee CV per generator, one manager and one Vision manager CV per department', () => {
    expect(CVS.filter((c) => c.kind === 'employee')).toHaveLength(110);
    expect(CVS.filter((c) => c.kind === 'manager')).toHaveLength(5);
    expect(CVS.filter((c) => c.kind === 'vision')).toHaveLength(5);
  });

  it('Crisis Manager CVs: one per department, x3 crits become x3 × 2^level once found', async () => {
    const { deptCritMult } = await import('../src/engine/advisors');
    const { cvUpgradeInsights } = await import('../src/engine/cvs');
    expect(CVS.filter((c) => c.kind === 'crit')).toHaveLength(5);
    const s = newGame(3, 0);
    expect(deptCritMult(s, 'kitchen')).toBe(3);
    s.cvs['kitchen:crit'] = { level: 1, cards: 1 };
    expect(deptCritMult(s, 'kitchen')).toBe(6);
    s.cvs['kitchen:crit'] = { level: 4, cards: 0 };
    expect(deptCritMult(s, 'kitchen')).toBe(48);
    expect(deptCritMult(s, 'comms')).toBe(3);
    // Vision and Crisis managers upgrade at the epic (manager) price; Luck managers and employees at the common one.
    for (const id of ['kitchen:mgr', 'kitchen:vis', 'kitchen:crit']) expect([1, 5, 10].map((l) => cvUpgradeInsights(l, id))).toEqual([100, 6000, 500000]);
    for (const id of ['kitchen:0', 'kitchen:luck']) expect([1, 5, 10].map((l) => cvUpgradeInsights(l, id))).toEqual([50, 800, 20000]);
  });

  it('drop rates match the odds shown in the game (seeded statistical test)', () => {
    const s = newGame(12345, 0);
    s.years = 12; // everything can drop
    const rates = cvDropRates(s);
    const counts: Record<CvKind, number> = { employee: 0, manager: 0, vision: 0, luck: 0, crit: 0 };
    const N = 50_000;
    for (let i = 0; i < N; i++) counts[CV_BY_ID[drawCv(s).id].kind] += 1;
    for (const k of Object.keys(rates) as CvKind[]) {
      const observed = (counts[k] / N) * 100;
      const sd = Math.sqrt(((rates[k] / 100) * (1 - rates[k] / 100)) / N) * 100;
      expect(Math.abs(observed - rates[k])).toBeLessThan(4 * sd + 0.1);
    }
  });

  it('year 1 drops only Intern and Coordinator CVs; year 2 adds the Kitchen manager, year 4 its Vision manager', () => {
    const s = newGame(7, 0);
    for (let i = 0; i < 500; i++) expect(['kitchen:0', 'kitchen:1']).toContain(drawCv(s).id);
    expect(cvDropRates(s)).toEqual({ employee: 100, manager: 0, vision: 0, luck: 0, crit: 0 });
    s.years = 2;
    expect(droppableCvs(s, 'manager').map((c) => c.id)).toEqual(['kitchen:mgr']);
    expect(droppableCvs(s, 'vision')).toHaveLength(0);
    s.years = 4;
    expect(droppableCvs(s, 'vision').map((c) => c.id)).toEqual(['kitchen:vis']);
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

  it('packs use free packs first, then stock options', () => {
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

  it('levels need 2, 4, 10, 25 ... cards, which are spent', () => {
    expect(CV_LEVEL_NEED).toEqual([2, 4, 10, 25, 50, 100, 250, 500, 1000, 2000]);
    const s = newGame(1, 0);
    addCvCard(s, 'comms:1', 5);
    s.insights = 1000;
    expect(upgradeCv(s, 'comms:1')).toBe(true);
    expect(s.cvs['comms:1']).toEqual({ level: 2, cards: 3 });
    expect(upgradeCv(s, 'comms:1')).toBe(false); // the next level needs 4
    expect(s.stats.genUpgrades).toBe(1);
  });

  it('headhunting buys one specific CV with Insights', () => {
    const s = newGame(1, 0);
    s.insights = 1000;
    expect(headhunt(s, 'comms:mgr')).toBe(false); // not before year 4
    s.years = 4;
    expect(headhunt(s, 'comms:mgr')).toBe(true);
    expect(s.cvs['comms:mgr'].cards).toBe(1);
    expect(s.insights).toBe(1000 - CV_HEADHUNT_COST.manager);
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

  it('python intern puts a department on overtime, then leaves for a while', () => {
    const s = newGame(1, 0);
    s.rank = 1;
    s.cards.python = { level: 1, dupes: 0, benched: false };
    const before = computeMods(s).speed.controlling;
    expect(activateAutomation(s, 'python')).toBe(true);
    expect(automationStatus(s, 'python')).toBe('active');
    const m = computeMods(s);
    expect(m.overtime.controlling).toBe(true);
    expect(m.speed.controlling).toBeCloseTo(before * 3);
    advance(s, 16 * 60_000, 1000);
    expect(automationStatus(s, 'python')).toBe('away');
    expect(computeMods(s).overtime.controlling).toBe(false);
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

  it('parked coworker cards have no effect in the game right now', () => {
    const s = newGame(3, 0);
    s.cards.excel = { level: 5, dupes: 0, benched: false };
    expect(computeModsBase(s).prod.controlling).toBe(1);
    expect(computeMods(s).prod.controlling).toBeGreaterThan(1);
  });
});
