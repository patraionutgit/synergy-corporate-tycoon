import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/content/balance';
import {
  D,
  MIGRATIONS,
  applyOffline,
  comboMult,
  computeMods,
  cycleSec,
  grantMail,
  mailStockOptions,
  newGame,
  openMail,
  outputPerUnit,
  promote,
  scheduleMail,
  stepMail,
  tapGenerator,
  tick,
} from '../src/engine';
import { automateAll } from './helpers';

const tapFor = (s: ReturnType<typeof newGame>, taps: number) => {
  for (let i = 0; i < taps; i++) {
    tapGenerator(s, 'kitchen', 0, computeMods(s));
    s.time += 200;
  }
};
/** Expected units per second of one Intern. */
const rate = (s: ReturnType<typeof newGame>) => {
  const m = computeMods(s);
  return outputPerUnit(s, 'kitchen', 0, m) / cycleSec('kitchen', 0, m, s);
};

describe('TAP x10', () => {
  it('turns x5 into x50 with the same number of taps, and gives exactly 10 times the output', () => {
    const plain = newGame(1, 0);
    const boosted = newGame(1, 0);
    for (const s of [plain, boosted]) s.depts.kitchen.tiersOpen = 3; // Interns reach x5
    boosted.tapBoostUntil = BALANCE.tapBoostSec * 1000;
    tapFor(plain, 10);
    tapFor(boosted, 10);
    expect(comboMult(plain, 'kitchen', 0)).toBeCloseTo(3);
    expect(comboMult(boosted, 'kitchen', 0)).toBeCloseTo(30);
    tapFor(plain, 10);
    tapFor(boosted, 10);
    expect(comboMult(plain, 'kitchen', 0)).toBeCloseTo(5);
    expect(comboMult(boosted, 'kitchen', 0)).toBeCloseTo(50);
    expect(rate(boosted) / rate(plain)).toBeCloseTo(10);
  });

  it('does nothing without tapping and ends after 3 minutes', () => {
    const s = newGame(1, 0);
    const base = rate(s);
    s.tapBoostUntil = BALANCE.tapBoostSec * 1000;
    expect(rate(s)).toBeCloseTo(base);
    s.time = BALANCE.tapBoostSec * 1000;
    tapFor(s, 20);
    expect(comboMult(s, 'kitchen', 0)).toBeCloseTo(3);
  });

  it('a combo running when you leave does not count for the time away', () => {
    const calm = automateAll(newGame(1, 0));
    const tapped = automateAll(newGame(1, 0));
    tapped.tapBoostUntil = BALANCE.tapBoostSec * 1000;
    tapGenerator(tapped, 'kitchen', 0, computeMods(tapped));
    applyOffline(calm, 3600_000);
    applyOffline(tapped, 3600_000);
    expect(tapped.stats.produced.kitchen.div(calm.stats.produced.kitchen).toNumber()).toBeCloseTo(1, 3);
  });
});

describe('bonus emails', () => {
  it('come every 30-60 s, fly for 10 s, and can only be opened while flying', () => {
    const s = newGame(5, 0);
    const gaps = new Set<number>();
    for (let i = 0; i < 200; i++) {
      scheduleMail(s);
      const gap = s.mailAt - s.time;
      gaps.add(gap);
      expect(gap).toBeGreaterThanOrEqual(30_000);
      expect(gap).toBeLessThanOrEqual(60_000);
      expect(openMail(s)).toBeNull();
      s.time = s.mailAt;
      stepMail(s);
      expect(s.mailUntil - s.time).toBe(10_000);
      if (i % 2) expect(openMail(s)).not.toBeNull();
      else {
        s.time = s.mailUntil;
        expect(openMail(s)).toBeNull();
        stepMail(s);
      }
      expect(s.mailUntil).toBe(0);
    }
    expect(gaps.size).toBeGreaterThan(20);
  });

  it('hold Stock Options about 5 % of the time; no stack bonus before a role has 10', () => {
    const s = newGame(7, 0);
    const roll = (n: number) => {
      const count = { passive: 0, stack: 0, stock: 0 };
      for (let i = 0; i < n; i++) {
        s.mailUntil = s.time + 1;
        count[openMail(s)!]++;
      }
      return count;
    };
    expect(roll(500).stack).toBe(0);
    s.depts.kitchen.gens[0].owned = D(10);
    const c = roll(20_000);
    expect(c.stock / 20_000).toBeGreaterThan(0.042);
    expect(c.stock / 20_000).toBeLessThan(0.058);
    expect(Math.abs(c.passive - c.stack) / 20_000).toBeLessThan(0.03);
  });

  it('x2 passive: 30 s, or 2 min with an ad, for production and Visibility; a second one adds time', () => {
    const s = newGame(1, 0);
    const base = computeMods(s);
    grantMail(s, 'passive', false);
    expect(s.buffs[0].until).toBe(30_000);
    grantMail(s, 'passive', true);
    expect(s.buffs).toHaveLength(1);
    expect(s.buffs[0].until).toBe(150_000);
    const m = computeMods(s);
    expect(m.prod.kitchen / base.prod.kitchen).toBeCloseTo(2);
    expect(m.visGlobal / base.visGlobal).toBeCloseTo(2);
    s.time = 150_000;
    tick(s);
    expect(s.buffs).toHaveLength(0);
  });

  it('+10 % / +25 % of every role, in whole units', () => {
    const s = newGame(1, 0);
    s.depts.kitchen.gens[0].owned = D(1005);
    s.depts.kitchen.gens[1].owned = D(40);
    s.depts.comms.gens[0].owned = D(3);
    grantMail(s, 'stack', false);
    expect(s.depts.kitchen.gens[0].owned.toNumber()).toBe(1105);
    expect(s.depts.kitchen.gens[1].owned.toNumber()).toBe(44);
    expect(s.depts.comms.gens[0].owned.toNumber()).toBe(3);
    grantMail(s, 'stack', true);
    expect(s.depts.kitchen.gens[1].owned.toNumber()).toBe(55);
  });

  it('Stock Options: 10, +1 every 10 years, double with an ad', () => {
    const s = newGame(1, 0);
    const at = (years: number, ad: boolean) => mailStockOptions({ ...s, years }, ad);
    expect([at(1, false), at(9, false), at(10, false), at(105, false)]).toEqual([10, 10, 11, 20]);
    expect([at(1, true), at(105, true)]).toEqual([20, 40]);
    const before = s.stockOptions;
    grantMail(s, 'stock', true);
    expect(s.stockOptions - before).toBe(20);
  });

  it('an email x2 paid with an ad survives leaving the app for a moment and a promotion', () => {
    const s = newGame(1, 0);
    grantMail(s, 'passive', true);
    applyOffline(s, 20_000);
    expect(s.buffs[0].until - s.time).toBe(100_000);
    expect(s.mailAt).toBeGreaterThan(s.time);
    s.reviewReady = true;
    promote(s);
    expect(s.buffs).toHaveLength(1);
    applyOffline(s, 200_000);
    expect(s.buffs).toHaveLength(0);
  });
});

describe('save v12 → v13', () => {
  it('drops the old office event and its buffs, keeps campaigns', () => {
    const out = MIGRATIONS[12]({
      version: 12,
      time: 5000,
      event: { id: 'fridayDeadline', expires: 9000 },
      nextEventAt: 7000,
      buffs: [{ source: 'uselessMeeting:cancel', until: 9e9 }, { source: 'campaign:kitchen', until: 9e9 }],
    });
    expect(out.version).toBe(13);
    expect('event' in out).toBe(false);
    expect(out.buffs).toHaveLength(1);
    expect(out.mailAt).toBe(35_000);
  });
});
