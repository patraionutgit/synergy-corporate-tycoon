/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it } from 'vitest';
import { OKRS, OKR_EXTRA, okrTarget, okrsRequired, yearQuest } from '../src/content/okrs';
import { RANKS } from '../src/content/ranks';
import { okrRatio } from '../src/engine/okrs';
import { FOLDER_CVS, FOLDER_INSIGHTS, folderInsightScale } from '../src/content/folders';
import { automateAll } from './helpers';
import { ADVISOR_CARD_COST, ADVISOR_LEVEL_NEED, yearlyStockOptions } from '../src/content/advisors';
import { CVS } from '../src/content/cvs';
import { t } from '../src/content/strings/i18n';
import {
  D,
  activeOkrs,
  addCvCard,
  applyOffline,
  checkOkrs,
  claimOkr,
  computeMods,
  deserialize,
  advisorState,
  advisorCardCost,
  buyAdvisorCard,
  buyInsightPack,
  deptLuck,
  openShopFolder,
  productionAdvisorMult,
  shopFolderStatus,
  upgradeAdvisor,
  visionAdvisorMult,
  visibleTierCount,
  rankForYear,
  levelInsights,
  notePeaks,
  collectInsights,
  drawGoldCvs,
  isAutomated,
  stepProduction,
  tapGenerator,
  ownedBarFill,
  buyCount,
  isTierUnlocked,
  tierUnlockCost,
  unlockTier,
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
    const s = automateAll(newGame(1, 0));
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
    expect(OKRS).toHaveLength(200);
    for (let y = 1; y <= 100; y++) expect(OKRS[y - 1].length - OKR_EXTRA).toBe(okrsRequired(y));
    expect(okrsRequired(1)).toBe(9);
    expect(okrsRequired(10)).toBe(12);
    expect(okrsRequired(25)).toBe(16);
    expect(okrsRequired(50)).toBe(20);
    expect(okrsRequired(75)).toBe(24);
    const s = newGame(1, 0);
    for (let i = 0; i < okrsRequired(1); i++) {
      expect(activeOkrs(s)).toHaveLength(3);
      const o = activeOkrs(s)[0];
      s.okrDone.push(o.id);
      expect(claimOkr(s, o.id)).not.toBeNull();
    }
    expect(s.reviewReady).toBe(true);
    // The two KPIs still open stay to be finished; no new ones come in.
    const left = activeOkrs(s);
    expect(left).toHaveLength(2);
    for (const o of left) {
      s.okrDone.push(o.id);
      expect(claimOkr(s, o.id)).not.toBeNull();
    }
    expect(activeOkrs(s)).toHaveLength(0);
  });

  it('uses own / produce KPIs plus one yearly quest: Insights, folders or CV upgrades', () => {
    for (const o of OKRS.flat()) expect(['own', 'produce', 'genUpgrades', 'earnInsights', 'openFolders']).toContain(o.goal.type);
    for (let y = 1; y <= 100; y++) {
      const q = yearQuest(y);
      const found = OKRS[y - 1].filter((o) => JSON.stringify(o.goal) === JSON.stringify(q.goal));
      expect(found.length).toBeGreaterThanOrEqual(1);
      const g = q.goal;
      if (g.type === 'openFolders') expect(g.count).toBe(y < 20 ? 1 : y < 40 ? 2 : y < 60 ? 3 : y < 80 ? 4 : 5);
      if (g.type === 'genUpgrades') expect(g.count).toBe(y < 30 ? 2 : y < 50 ? 3 : y < 80 ? 4 : 5);
    }
    expect(yearQuest(1).goal.type).toBe('openFolders');
    expect(yearQuest(2).goal.type).toBe('genUpgrades');
    expect(yearQuest(3).goal.type).toBe('earnInsights');
  });
});

describe('Vision manager CV', () => {
  it('doubles that category Vision per level', () => {
    const s = newGame(1, 0);
    s.depts.kitchen.vision = 3; // +4 VIS/s
    const before = visPerSec(s, computeMods(s)).toNumber();
    addCvCard(s, 'kitchen:vis', 2);
    s.insights = 100; // epic manager price
    expect(upgradeCv(s, 'kitchen:vis')).toBe(true);
    expect(visPerSec(s, computeMods(s)).toNumber()).toBeCloseTo(before + 4);
  });
});

describe('KPI folders', () => {
  it('exactly one gold folder among the 6 KPIs of a year, gold ones are richer', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = newGame(seed, 0);
      const kinds: string[] = [];
      for (let i = 0; i < okrsRequired(1); i++) {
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
    s.years = 90;
    s.reviewReady = true;
    expect(promote(s)).toBe(true);
    expect(s.rank).toBe(11);
    expect(s.years).toBe(91);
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

describe('manual work until the first CV', () => {
  it('a generator without a CV waits for a tap, runs one cycle, then stops', () => {
    const s = newGame(1, 0);
    const mods = computeMods(s);
    expect(isAutomated(s, 'kitchen', 0)).toBe(false);
    stepProduction(s, mods, 5);
    expect(s.stats.produced.kitchen.toNumber()).toBe(0);
    expect(tapGenerator(s, 'kitchen', 0, mods)).toBe(true);
    stepProduction(s, mods, 5); // one 1.2 s cycle only
    expect(s.stats.produced.kitchen.toNumber()).toBe(1);
    stepProduction(s, mods, 5);
    expect(s.stats.produced.kitchen.toNumber()).toBe(1);
  });

  it('the first CV card of a job automates it, also while away', () => {
    const s = newGame(1, 0);
    s.cvs['kitchen:0'] = { level: 1, cards: 1 };
    expect(isAutomated(s, 'kitchen', 0)).toBe(true);
    stepProduction(s, computeMods(s), 6);
    expect(s.stats.produced.kitchen.toNumber()).toBe(5);
    const manual = newGame(1, 0);
    applyOffline(manual, 3600_000);
    expect(manual.stats.produced.kitchen.toNumber()).toBe(0);
  });
});

describe('owned bar and buy steps', () => {
  it('the bar keeps the highest band reached', () => {
    expect(ownedBarFill({ owned: D(1300), peakExp: 3 })).toBeCloseTo(300 / 9000);
    expect(ownedBarFill({ owned: D(900), peakExp: 3 })).toBe(0);
    expect(ownedBarFill({ owned: D(5), peakExp: 0 })).toBeCloseTo(0.5);
  });

  it('1% and 10% spend that share of the budget, at least one unit', () => {
    const s = newGame(1, 0);
    const mods = computeMods(s);
    s.vis = D(1e6);
    const ten = buyCount(s, 'kitchen', 0, '10%', mods).toNumber();
    const one = buyCount(s, 'kitchen', 0, '1%', mods).toNumber();
    expect(ten).toBeGreaterThan(one);
    expect(one).toBeGreaterThanOrEqual(1);
    s.vis = D(20);
    expect(buyCount(s, 'kitchen', 0, '1%', mods).toNumber()).toBe(1); // 0.2 VIS is not enough, at least 1
    expect(buyCount(s, 'kitchen', 0, 100, mods).toNumber()).toBe(20);
  });
});

describe('locked roles', () => {
  it('higher roles unlock in order by spending saved work', () => {
    const s = newGame(1, 0);
    expect(isTierUnlocked(s, 'kitchen', 1)).toBe(false);
    s.depts.kitchen.resource = D(tierUnlockCost(1) - 1);
    expect(unlockTier(s, 'kitchen', 1)).toBe(false);
    s.depts.kitchen.resource = D(tierUnlockCost(1) + 5);
    expect(unlockTier(s, 'kitchen', 2)).toBe(false); // in order
    expect(unlockTier(s, 'kitchen', 1)).toBe(true);
    expect(s.depts.kitchen.resource.toNumber()).toBe(5);
    expect(isTierUnlocked(s, 'kitchen', 1)).toBe(true);
    s.reviewReady = true;
    promote(s);
    expect(isTierUnlocked(s, 'kitchen', 1)).toBe(false); // locks again next year
  });

  it('old saves keep every role they already had', () => {
    const raw = JSON.parse(serialize(newGame(1, 0)));
    raw.version = 6;
    for (const d of Object.values<any>(raw.depts)) delete d.tiersOpen;
    raw.depts.kitchen.gens[2].owned = { $d: '4' };
    const m = migrate(raw);
    expect(m.depts.kitchen.tiersOpen).toBe(3);
    expect(m.depts.comms.tiersOpen).toBe(1);
  });
});

describe('gold folders', () => {
  it('always hold at least one manager or Vision manager CV once one can drop', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const s = newGame(seed, 0);
      s.years = 2;
      const draws = drawGoldCvs(s, FOLDER_CVS.gold);
      expect(draws).toHaveLength(FOLDER_CVS.gold);
      expect(draws.some((d) => d.id === 'kitchen:mgr')).toBe(true);
    }
    const y1 = newGame(1, 0); // year 1: nothing special can drop yet
    expect(drawGoldCvs(y1, FOLDER_CVS.gold).every((d) => ['kitchen:0', 'kitchen:1'].includes(d.id))).toBe(true);
  });
});

describe('level Insights', () => {
  it('each new power of ten pays (department + 1) x (tier + 1) Insights', () => {
    expect(levelInsights('kitchen', 0)).toBe(1);
    expect(levelInsights('kitchen', 1)).toBe(2);
    expect(levelInsights('comms', 0)).toBe(2);
    expect(levelInsights('comms', 1)).toBe(4);
    expect(levelInsights('controlling', 2)).toBe(9);
    const s = newGame(1, 0);
    s.depts.kitchen.gens[0].owned = D(9);
    notePeaks(s);
    expect(s.insights).toBe(0);
    s.depts.kitchen.gens[0].owned = D(10);
    notePeaks(s);
    expect(s.insights).toBe(0); // waits on the role
    expect(s.depts.kitchen.gens[0].pendingInsights).toBe(1);
    expect(collectInsights(s, 'kitchen', 0)).toBe(1);
    expect(s.insights).toBe(1);
    s.depts.kitchen.gens[1].owned = D(1500); // 1 → 1000 Coordinators: three new levels x 2
    notePeaks(s);
    expect(collectInsights(s, 'kitchen', 1)).toBe(6);
    s.depts.kitchen.gens[0].owned = D(5); // spending does not pay again
    s.depts.kitchen.gens[0].owned = D(50);
    notePeaks(s);
    expect(collectInsights(s, 'kitchen', 0)).toBe(0);
    s.depts.kitchen.gens[2].owned = D(10);
    notePeaks(s);
    s.reviewReady = true;
    promote(s); // uncollected Insights are paid when the year ends
    expect(s.insights).toBe(7 + 3);
  });
});

describe('200 years', () => {
  it('rank titles are spread over the years', () => {
    expect(rankForYear(1)).toBe(0);
    expect(rankForYear(2)).toBe(0);
    expect(rankForYear(3)).toBe(1);
    expect(rankForYear(84)).toBe(10);
    expect(rankForYear(85)).toBe(11);
    expect(rankForYear(100)).toBe(11);
    // After CEO: the reptilian ladder, years 101-200.
    expect(t(`rank.${RANKS[rankForYear(101)].id}`)).toBe('Reptilian Intern');
    expect(t(`rank.${RANKS[rankForYear(184)].id}`)).toBe('Reptilian C-Level');
    expect(t(`rank.${RANKS[rankForYear(200)].id}`)).toBe('Reptilian CEO');
  });

  it('late KPI targets past 1e308 stay finite and reachable', () => {
    const late = OKRS.flat().filter((o) => o.goal.type === 'produce' && okrTarget(o.goal).gt('1e308'));
    expect(late.length).toBeGreaterThan(0);
    for (const o of late) expect(Number.isFinite(okrTarget(o.goal).exponent)).toBe(true);
    const s = newGame(1, 0);
    const o = late[0];
    if (o.goal.type !== 'produce') throw new Error('produce KPI expected');
    s.years = o.year;
    s.stats.produced[o.goal.dept] = okrTarget(o.goal).mul(0.5);
    expect(okrRatio(s, o)).toBeCloseTo(0.5, 5);
  });

  it('a review pays promotion rewards only when the title changes', () => {
    const s = newGame(1, 0);
    s.reviewReady = true;
    promote(s); // year 2, still Intern
    expect(s.insights).toBe(0);
    s.reviewReady = true;
    promote(s); // year 3, Junior Associate
    expect(s.rank).toBe(1);
    expect(s.insights).toBeGreaterThan(0);
  });

  it('every department has 22 roles; higher ones open with the years', () => {
    const s = newGame(1, 0);
    expect(s.depts.kitchen.gens).toHaveLength(22);
    s.depts.kitchen.resource = D('1e30');
    for (let t = 1; t <= 3; t++) expect(unlockTier(s, 'kitchen', t)).toBe(true);
    expect(unlockTier(s, 'kitchen', 4)).toBe(false); // year 2
    s.years = 2;
    expect(unlockTier(s, 'kitchen', 4)).toBe(true);
  });

  it('old saves get all 22 roles and a title that fits their year', () => {
    const raw = JSON.parse(serialize(newGame(1, 0)));
    raw.version = 7;
    raw.years = 4;
    raw.rank = 3;
    for (const d of Object.values<any>(raw.depts)) d.gens = d.gens.slice(0, 5);
    const loaded = deserialize(JSON.stringify(raw));
    expect(loaded.depts.comms.gens).toHaveLength(22);
    expect(loaded.rank).toBe(1);
  });
});

describe('visible roles', () => {
  it('shows the roles discovered so far plus the next one, also in later years', () => {
    const s = newGame(1, 0);
    expect(visibleTierCount(s, 'kitchen')).toBe(2); // Intern + Coordinator to unlock
    s.depts.kitchen.resource = D('1e9');
    unlockTier(s, 'kitchen', 1);
    unlockTier(s, 'kitchen', 2);
    expect(visibleTierCount(s, 'kitchen')).toBe(4);
    s.reviewReady = true;
    promote(s); // new year: roles lock again but stay visible
    expect(isTierUnlocked(s, 'kitchen', 1)).toBe(false);
    expect(visibleTierCount(s, 'kitchen')).toBe(4);
  });
});

describe('advisors, luck and the shop', () => {
  it('advisor cards cost Stock Options; levels need 2, 4, 10, 20, 40 cards; multipliers x2..x64', () => {
    const s = newGame(1, 0);
    s.stockOptions = 20 + 30 + 45;
    expect(ADVISOR_CARD_COST).toBe(20);
    expect(buyAdvisorCard(s, 'production')).toBe(true);
    expect(advisorState(s, 'production')).toEqual({ level: 1, cards: 0, bought: 1 });
    expect(advisorCardCost(s, 'production')).toBe(30);
    expect(productionAdvisorMult(s)).toBe(2);
    buyAdvisorCard(s, 'production');
    buyAdvisorCard(s, 'production');
    expect(s.stockOptions).toBe(0);
    expect(upgradeAdvisor(s, 'production')).toBe(true);
    expect(productionAdvisorMult(s)).toBe(4);
    expect(ADVISOR_LEVEL_NEED).toEqual([2, 4, 10, 20, 40]);
    s.advisors.vision = { level: 6, cards: 0 };
    expect(visionAdvisorMult(s)).toBe(64);
  });

  it('luck adds up from the Luck Advisor and the department Luck Manager', () => {
    const s = newGame(1, 0);
    expect(deptLuck(s, 'kitchen')).toBe(0);
    s.advisors.luck = { level: 2, cards: 0 };
    expect(deptLuck(s, 'kitchen')).toBeCloseTo(0.1);
    s.cvs['kitchen:luck'] = { level: 3, cards: 0 };
    expect(deptLuck(s, 'kitchen')).toBeCloseTo(0.1 + 0.075);
    expect(deptLuck(s, 'comms')).toBeCloseTo(0.1);
  });

  it('luck is a critical strike: some cycles pay x3', () => {
    const s = automateAll(newGame(3, 0));
    s.depts.kitchen.tiersOpen = 1; // the Intern is the newest role: x3
    s.advisors.luck = { level: 6, cards: 0 }; // 30 %
    const mods = computeMods(s);
    for (let i = 0; i < 1000; i++) stepProduction(s, mods, 1.2);
    const avg = s.stats.produced.kitchen.toNumber() / 1000;
    // 30 % of cycles pay x3: 1 + 2 × 0.3 = 1.6 on average.
    expect(avg).toBeGreaterThan(1.45);
    expect(avg).toBeLessThan(1.75);
  });

  it('max tap combo is x3 on the newest role of a department, +1 for each older one', async () => {
    const { comboMaxFor, comboMult, tapGenerator } = await import('../src/engine/production');
    const s = newGame(1, 0);
    s.depts.kitchen.tiersOpen = 3;
    expect([0, 1, 2].map((t) => comboMaxFor(s, 'kitchen', t))).toEqual([5, 4, 3]);
    expect(comboMaxFor(s, 'comms', 0)).toBe(3);
    // Tapping fast: the Intern climbs to x5, the newest role stops at x3.
    s.depts.kitchen.gens[2].owned = D(1);
    const mods = computeMods(s);
    for (let i = 0; i < 40; i++) {
      tapGenerator(s, 'kitchen', 0, mods);
      tapGenerator(s, 'kitchen', 2, mods);
    }
    expect(comboMult(s, 'kitchen', 0)).toBeCloseTo(5);
    expect(comboMult(s, 'kitchen', 2)).toBeCloseTo(3);
  });

  it('a free shop folder every 3 hours, at most 2 stored; every 5th gold, every 50th red with an Advisor', () => {
    const s = newGame(1, 0);
    expect(shopFolderStatus(s, 0).ready).toBe(1);
    expect(shopFolderStatus(s, 10 * 3600_000).ready).toBe(2); // capped
    let now = 10 * 3600_000;
    const kinds: string[] = [];
    for (let i = 0; i < 50; i++) {
      now += 3 * 3600_000;
      const f = openShopFolder(s, now)!;
      kinds.push(f.kind);
      if (f.kind === 'red') expect(f.advisors).toHaveLength(1);
    }
    expect(kinds[3]).toBe('normal');
    expect(kinds[4]).toBe('gold');
    expect(kinds[49]).toBe('red');
  });

  it('insight packs cost Stock Options and grow with the years', () => {
    const s = newGame(1, 0);
    s.stockOptions = 100;
    const y1 = buyInsightPack(s, 'small');
    s.years = 30;
    expect(buyInsightPack(s, 'small')).toBeGreaterThan(y1 * 4);
  });

  it('every review pays Stock Options; unlocking a role gives its first unit', () => {
    const s = newGame(1, 0);
    const so = s.stockOptions;
    s.reviewReady = true;
    promote(s);
    expect(s.stockOptions).toBe(so + yearlyStockOptions(1));
    s.depts.kitchen.resource = D(1e6);
    unlockTier(s, 'kitchen', 1);
    expect(s.depts.kitchen.gens[1].owned.toNumber()).toBe(1);
  });

  it('every CV has its own joke', () => {
    for (const c of CVS) expect(t(`cvQuote.${c.id}`)).not.toBe(`cvQuote.${c.id}`);
  });
});

describe('planned KPI folders', () => {
  it('fixes the gold KPIs in advance and pays exactly what the pop-up shows', async () => {
    const { plannedGoldKpis, kpiFolder } = await import('../src/engine/okrs');
    const { kpiStep } = await import('../src/content/folders');
    const { okrsRequired, yearKpis } = await import('../src/content/okrs');
    for (const y of [1, 10, 25, 50, 75, 100]) {
      const gold = plannedGoldKpis(y);
      expect(gold.size).toBe(kpiStep(y).gold);
      const firstIds = yearKpis(y).slice(0, okrsRequired(y)).map((o) => o.id);
      for (const id of gold) expect(firstIds).toContain(id);
      expect([...plannedGoldKpis(y)]).toEqual([...gold]);
    }
    const s = newGame(1, 0);
    const ids = yearKpis(1).map((o) => o.id);
    expect(ids.filter((id) => kpiFolder(s, id) === 'gold').length).toBe(1);
  });
});

describe('filled bars, manager costs, new departments', () => {
  it('each filled owned bar makes that role produce x1.1, paid as whole units rounded up', async () => {
    const { perCyclePayout, notePeaks } = await import('../src/engine/production');
    const { computeMods } = await import('../src/engine/modifiers');
    const { D } = await import('../src/engine');
    const s = newGame(1, 0);
    s.depts.kitchen.gens[0].owned = D(84);
    s.depts.kitchen.gens[0].peakExp = 1;
    const mods = computeMods(s);
    const before = perCyclePayout(s, 'kitchen', 0, mods).toNumber();
    s.depts.kitchen.gens[0].owned = D(840);
    notePeaks(s);
    expect(s.depts.kitchen.gens[0].boosts).toBe(1);
    s.depts.kitchen.gens[0].owned = D(84);
    expect(perCyclePayout(s, 'kitchen', 0, mods).toNumber()).toBe(Math.ceil(before * 1.1));
  });
  it('manager CVs cost 100, 500, 1000, 2500, 6000 Insights to upgrade', async () => {
    const { cvUpgradeInsights } = await import('../src/engine/cvs');
    expect([1, 2, 3, 4, 5].map((l) => cvUpgradeInsights(l, 'kitchen:mgr'))).toEqual([100, 500, 1000, 2500, 6000]);
    expect(cvUpgradeInsights(1, 'kitchen:0')).toBe(50);
  });
  it('every department starts with its first role hired', () => {
    const s = newGame(1, 0);
    for (const d of ['kitchen', 'comms', 'controlling', 'strategy', 'meetings'] as const) expect(s.depts[d].gens[0].owned.toNumber()).toBe(1);
  });
});

describe('coffee break cap', () => {
  it('ads stack Coffee Break up to 12 hours, then wait', async () => {
    const { canWatchBoostAd, boostAdWaitMs, boostAdGainMs } = await import('../src/engine/modifiers');
    const s = newGame(1, 0);
    expect(canWatchBoostAd(s)).toBe(true);
    s.boostUntil = s.time + (8 * 60 + 3) * 60_000;
    expect(canWatchBoostAd(s)).toBe(true);
    expect(boostAdGainMs(s)).toBe((3 * 60 + 57) * 60_000);
    s.boostUntil = s.time + 11 * 3600_000;
    expect(canWatchBoostAd(s)).toBe(false);
    expect(boostAdWaitMs(s)).toBe(3600_000);
  });
});

describe('perfect attendance', () => {
  it('pays one reward a day, counts days in a row, and resets after a missed day', async () => {
    const { attendanceStatus, claimAttendance } = await import('../src/engine/attendance');
    const s = newGame(1, 0);
    const day = 86_400_000;
    const t0 = new Date(2026, 10, 30, 12).getTime();
    expect(attendanceStatus(s, t0)).toEqual({ day: 1, streak: 1, canClaim: true });
    const ins = s.insights;
    expect(claimAttendance(s, t0)?.insights).toBe(100);
    expect(s.insights).toBe(ins + 100);
    expect(claimAttendance(s, t0 + 3600_000)).toBeNull();
    const d2 = claimAttendance(s, t0 + day)!;
    expect(d2.day).toBe(2);
    expect(d2.cvs.length).toBe(3);
    const so = s.stockOptions;
    expect(claimAttendance(s, t0 + 2 * day)?.stockOptions).toBe(10);
    expect(s.stockOptions).toBe(so + 10);
    for (let i = 3; i < 6; i++) claimAttendance(s, t0 + i * day);
    const gold = claimAttendance(s, t0 + 6 * day)!;
    expect(gold.day).toBe(7);
    expect(gold.folder).toBe('gold');
    expect(attendanceStatus(s, t0 + 7 * day).day).toBe(1);
    expect(attendanceStatus(s, t0 + 7 * day).streak).toBe(8);
    expect(attendanceStatus(s, t0 + 9 * day)).toEqual({ day: 1, streak: 1, canClaim: true });
  });
});

describe('CV collections', () => {
  it('finding CVs of a department raises its production: 5 → +5 %, 10 → +10 %, all 25 → +40 %', async () => {
    const { COLLECTION_STEPS } = await import('../src/content/collections');
    const { collectionBonus, collectionSize } = await import('../src/engine/collections');
    const { computeMods } = await import('../src/engine/modifiers');
    COLLECTION_STEPS.push({ found: 5, bonus: 0.05 }, { found: 10, bonus: 0.1 }, { found: 26, bonus: 0.4 });
    try {
      const s = newGame(1, 0);
      expect(collectionSize('kitchen')).toBe(26);
      const base = computeMods(s).prod.kitchen;
      const ids = CVS.filter((c) => c.dept === 'kitchen').map((c) => c.id);
      ids.slice(0, 5).forEach((id) => (s.cvs[id] = { level: 1, cards: 1 }));
      expect(collectionBonus(s, 'kitchen')).toBe(0.05);
      expect(computeMods(s).prod.kitchen).toBeCloseTo(base * 1.05);
      expect(computeMods(s).prod.comms).toBeCloseTo(base);
      ids.forEach((id) => (s.cvs[id] = { level: 2, cards: 0 }));
      expect(collectionBonus(s, 'kitchen')).toBe(0.4);
    } finally {
      COLLECTION_STEPS.splice(0, COLLECTION_STEPS.length);
    }
  });
});

describe('reminders', () => {
  it('plans the free folder, Coffee Break and attendance reminders', async () => {
    const { reminderPlan } = await import('../src/services/notifications');
    const s = newGame(1, 0);
    const now = new Date(2026, 10, 30, 20).getTime();
    s.shop = { ready: 0, since: now - 3600_000, opened: 0 };
    s.boostUntil = s.time + 11 * 3600_000;
    const plan = reminderPlan(s, now);
    const at = (id: number) => plan.find((p) => p.id === id)?.at;
    expect(at(1)).toBe(now + 2 * 3600_000);
    expect(at(2)).toBe(now + 3600_000);
    expect(at(3)).toBe(now + 11 * 3600_000);
    expect(new Date(at(4)!).getHours()).toBe(9);
    expect(at(4)! > now).toBe(true);
  });
});

describe('tap combo', () => {
  it('taps less than a second apart build a combo up to x3; slow roles get faster, 1 s roles pay more', async () => {
    const { tapGenerator, comboMult, cycleSec, outputPerUnit } = await import('../src/engine/production');
    const { computeMods } = await import('../src/engine/modifiers');
    const s = newGame(1, 0);
    const mods = computeMods(s);
    s.depts.kitchen.gens[1].owned = D(5);
    const slow = cycleSec('kitchen', 1, mods, s);
    for (let i = 0; i < 25; i++) {
      tapGenerator(s, 'kitchen', 1, mods);
      s.time += 300;
    }
    expect(comboMult(s, 'kitchen', 1)).toBe(3);
    expect(cycleSec('kitchen', 1, mods, s)).toBeCloseTo(slow / 3);
    s.time += 1100;
    expect(comboMult(s, 'kitchen', 1)).toBe(1);
    // A role at the 1 s cycle gets the combo as output instead.
    s.cvs['kitchen:0'] = { level: 3, cards: 0 };
    const base = outputPerUnit(s, 'kitchen', 0, mods);
    tapGenerator(s, 'kitchen', 0, mods);
    tapGenerator(s, 'kitchen', 0, mods);
    expect(cycleSec('kitchen', 0, mods, s)).toBe(1);
    expect(outputPerUnit(s, 'kitchen', 0, mods)).toBeCloseTo(base * 1.4);
  });
});

describe('CV drops', () => {
  it('marks first-time CVs as new and favours employee CVs with fewer than 3 cards', async () => {
    const { addCvCard, drawCvs } = await import('../src/engine/cvs');
    const s = newGame(1, 0);
    expect(addCvCard(s, 'kitchen:0').isNew).toBe(true);
    expect(addCvCard(s, 'kitchen:0').isNew).toBe(false);
    s.cvs['kitchen:0'] = { level: 3, cards: 5 };
    const counts: Record<string, number> = {};
    for (const d of drawCvs(s, 4000)) counts[d.id] = (counts[d.id] ?? 0) + 1;
    // kitchen:1 (the coordinator) starts with no cards, so it drops more often than the well-stocked intern.
    expect(counts['kitchen:1']).toBeGreaterThan(counts['kitchen:0']);
  });
});

describe('yearly quests', () => {
  it('count folders opened and Insights collected from the moment the quest appears', async () => {
    const { okrProgress, checkOkrs, activeOkrs: active } = await import('../src/engine/okrs');
    const { openShopFolder } = await import('../src/engine/advisors');
    const s = newGame(1, 0);
    s.shop.ready = 2;
    openShopFolder(s, Date.now()); // before any quest is on screen
    const quest = { id: 'x', year: 1, titleKey: '', goal: { type: 'openFolders' as const, count: 1 } };
    expect(okrProgress(s, quest).toNumber()).toBe(0);
    s.okrBase.x = s.stats.foldersOpened;
    openShopFolder(s, Date.now());
    expect(okrProgress(s, quest).toNumber()).toBe(1);
    expect(s.stats.insightsEarned).toBeGreaterThan(0);
    // The real year-1 quest gets its starting point when it becomes active.
    checkOkrs(s);
    for (const o of active(s)) if (o.goal.type === 'openFolders') expect(s.okrBase[o.id]).toBe(s.stats.foldersOpened);
  });

  it('a KPI folder already earned when a quest appears does not count for it', async () => {
    const { okrProgress, checkOkrs, claimOkr, activeOkrs: active, isQuestOkr } = await import('../src/engine/okrs');
    for (const year of [1, 3]) {
      const s = newGame(1, 0);
      s.years = year;
      // Clear KPIs until the year's quest reaches the screen (without letting it start counting yet).
      while (!active(s).some(isQuestOkr)) {
        const o = active(s)[0];
        s.okrDone.push(o.id);
        claimOkr(s, o.id);
      }
      const quest = active(s).find(isQuestOkr)!;
      const others = active(s).filter((o) => o !== quest);
      s.okrDone.push(others[0].id); // met before the quest is on screen, folder not opened yet
      checkOkrs(s);
      expect(claimOkr(s, others[0].id)).not.toBeNull();
      expect(okrProgress(s, quest).toNumber()).toBe(0);
      // A folder earned after the quest appeared does count.
      s.okrDone.push(others[1].id);
      expect(claimOkr(s, others[1].id)).not.toBeNull();
      expect(okrProgress(s, quest).toNumber()).toBeGreaterThan(0);
    }
  });

  it('hiring also costs the department work stock, much more for higher roles', async () => {
    const { BALANCE } = await import('../src/content/balance');
    const { hireResCost, maxAffordable, buy } = await import('../src/engine/production');
    const { computeMods } = await import('../src/engine/modifiers');
    const bal = BALANCE as { hireResBase: number };
    bal.hireResBase = 2;
    try {
      expect([0, 1, 2, 3].map(hireResCost)).toEqual([2, 100, 5000, 250000]);
      const s = newGame(1, 0);
      const mods = computeMods(s);
      s.vis = D(100);
      s.depts.kitchen.resource = D(7);
      expect(maxAffordable(s, 'kitchen', 0, mods).toNumber()).toBe(3);
      buy(s, 'kitchen', 0, 'max', mods);
      expect(s.depts.kitchen.resource.toNumber()).toBe(1);
    } finally {
      bal.hireResBase = 0;
    }
  });
});

describe('fast roles', () => {
  it('automated roles at the 1 s cycle pay a quarter of their cycle every 0.25 s', async () => {
    const { stepProduction, perCyclePayout } = await import('../src/engine/production');
    const { computeMods } = await import('../src/engine/modifiers');
    const s = newGame(1, 0);
    s.cvs['kitchen:0'] = { level: 3, cards: 1 };
    s.depts.kitchen.gens[0].owned = D(8);
    const mods = computeMods(s);
    const perCycle = perCyclePayout(s, 'kitchen', 0, mods).toNumber();
    stepProduction(s, mods, 0.25);
    expect(s.stats.produced.kitchen.toNumber()).toBeCloseTo(perCycle / 4);
    stepProduction(s, mods, 0.75);
    expect(s.stats.produced.kitchen.toNumber()).toBeCloseTo(perCycle);
  });
});

describe('pointless purchases', () => {
  it('flags buying under 0.1 % more of a stack of at least 1,000', async () => {
    const { isPointlessBuy } = await import('../src/engine/production');
    const s = newGame(1, 0);
    s.depts.kitchen.gens[0].owned = D(1_000_000);
    expect(isPointlessBuy(s, 'kitchen', 0, D(600))).toBe(true);
    expect(isPointlessBuy(s, 'kitchen', 0, D(5000))).toBe(false);
    s.depts.kitchen.gens[0].owned = D(500);
    expect(isPointlessBuy(s, 'kitchen', 0, D(0.1))).toBe(false);
  });
});

describe('previous-role cost cap', () => {
  it('a unit never costs more than 1,000 of the role below', async () => {
    const { unitCost, bulkPrevCost, maxAffordable } = await import('../src/engine/production');
    const s = automateAll(newGame(1, 0));
    const mods = computeMods(s);
    s.depts.kitchen.gens[1].bought = 5000; // way past the cap
    expect(unitCost('kitchen', 1, mods, s).prev.toNumber()).toBe(1000);
    expect(bulkPrevCost(s, 'kitchen', 1, D(3), mods).toNumber()).toBe(3000);
    s.depts.kitchen.gens[0].owned = D(10_500);
    s.vis = D(1e9);
    s.depts.kitchen.resource = D(1e9);
    expect(maxAffordable(s, 'kitchen', 1, mods).toNumber()).toBe(10);
    // Below the cap the price still grows, then flattens.
    s.depts.kitchen.gens[1].bought = 0;
    const first = unitCost('kitchen', 1, mods, s).prev.toNumber();
    const many = bulkPrevCost(s, 'kitchen', 1, D(1000), mods).toNumber();
    expect(many).toBeGreaterThan(first * 1000);
    expect(many).toBeLessThanOrEqual(1000 * 1000);
  });
});

describe('Visibility sinks', () => {
  it('Personal Brand costs growing VIS, adds 5 % production per level and survives promotions', async () => {
    const { brandCost, buyBrand } = await import('../src/engine/brand');
    const { resetRun } = await import('../src/engine/state');
    const s = newGame(1, 0);
    const before = computeMods(s).prod.kitchen;
    s.vis = D(500);
    expect(buyBrand(s)).toBe(true);
    expect(s.vis.toNumber()).toBe(0);
    expect(brandCost(1).toNumber()).toBe(1250);
    expect(buyBrand(s)).toBe(false);
    expect(computeMods(s).prod.kitchen).toBeCloseTo(before * 1.05);
    resetRun(s);
    expect(s.brand).toBe(1);
  });

  it('a campaign costs 30 minutes of VIS income and doubles one department for 15 minutes', async () => {
    const { campaignCost, launchCampaign, campaignLeft } = await import('../src/engine/brand');
    const s = newGame(1, 0);
    const mods = computeMods(s);
    expect(campaignCost(s, mods).toNumber()).toBe(1800); // 1 VIS/s x 1800 s
    s.vis = D(5000);
    expect(launchCampaign(s, 'kitchen', mods)).toBe(true);
    expect(s.vis.toNumber()).toBe(3200);
    expect(launchCampaign(s, 'kitchen', mods)).toBe(false); // one at a time
    expect(campaignLeft(s, 'kitchen')).toBe(900_000);
    expect(computeMods(s).prod.kitchen).toBeCloseTo(mods.prod.kitchen * 2);
    expect(computeMods(s).prod.comms).toBeCloseTo(mods.prod.comms);
  });
});
