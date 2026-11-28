/**
 * Balance simulator: plays the real engine with a greedy "optimal-ish" policy
 * and prints the time to reach each rank.
 *
 *   npm run sim                      72 h, both play styles
 *   npm run sim -- --hours 24
 *   npm run sim -- --style active    always playing
 *   npm run sim -- --style idle      10 min sessions every 2 h, offline in between
 */
import { DEPT_IDS, TIER_COUNT } from '../src/content/departments';
import { OKRS } from '../src/content/okrs';
import { RANKS } from '../src/content/ranks';
import {
  activeOkrs,
  applyOffline,
  buy,
  cycleSec,
  maxAffordable,
  outputPerUnit,
  tapGenerator,
  visPerUnit,
  unitCost,
  type Decimal,
  canOpenPack,
  chooseEvent,
  claimOkr,
  computeMods,
  formatDuration,
  formatNumber,
  genUpgradeCost,
  isDeptUnlocked,
  isTierUnlocked,
  newGame,
  openPack,
  promote,
  tick,
  upgradeGen,
  type GameState,
} from '../src/engine';

const args = process.argv.slice(2);
const arg = (name: string, def: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const HOURS = Number(arg('hours', '72'));
const STYLE = arg('style', 'both');
const STEP_MS = 500;
const SESSION_MIN = Number(arg('session', '10'));
const GAP_MIN = Number(arg('gap', '120'));

/** One "player decision": claim, promote, tap, upgrade, buy. */
const VERBOSE = args.includes('--verbose');
let simWall = 0;
function decide(s: GameState, manual: boolean): void {
  for (const o of activeOkrs(s)) if (claimOkr(s, o.id) && VERBOSE) console.log(`    ${formatDuration(simWall).padStart(8)}  ${o.id} ${o.titleKey}`);
  if (s.reviewReady && promote(s)) return;
  let mods = computeMods(s);
  if (s.event) chooseEvent(s, s.event.id === 'replyAllStorm' ? 'mute' : s.event.id === 'uselessMeeting' ? 'attend' : 'sprint', mods);
  while (canOpenPack(s)) openPack(s);
  // A playing human taps the tier 1 of each department now and then.
  if (manual) for (const d of DEPT_IDS) tapGenerator(s, d, 0, mods);

  // Spend Insights on the cheapest generator upgrade among owned tiers.
  for (let guard = 0; guard < 20; guard++) {
    let best: [string, number, number] | null = null;
    for (const d of DEPT_IDS) {
      if (!isDeptUnlocked(s, d)) continue;
      for (let t = 0; t < TIER_COUNT; t++) {
        if (s.depts[d].gens[t].owned.lte(0)) continue;
        const c = genUpgradeCost(s, d, t);
        if (!best || c < best[2]) best = [d, t, c];
      }
    }
    if (!best || s.insights < best[2] * 2) break;
    upgradeGen(s, best[0] as (typeof DEPT_IDS)[number], best[1]);
  }

  mods = computeMods(s);
  buyBest(s, mods);
}

type DeptId = (typeof DEPT_IDS)[number];
const HORIZON = 900; // seconds a player "plans ahead"

/** Tier-1-equivalent units one unit of (d, t) creates over the horizon (chain integral). */
function chainUnits(s: GameState, d: DeptId, t: number, mods: ReturnType<typeof computeMods>): number {
  let units = 1;
  for (let k = t; k >= 1; k--) units *= (outputPerUnit(s, d, k, mods) / cycleSec(d, k, mods)) * (HORIZON / (t - k + 2));
  return units;
}

function visRate(s: GameState, d: DeptId, n1: Decimal, mods: ReturnType<typeof computeMods>): Decimal {
  return n1.mul((outputPerUnit(s, d, 0, mods) / cycleSec(d, 0, mods)) * visPerUnit(d, mods));
}

/** VIS-equivalent value of one unit of a tier (what it costs to make). */
function unitValue(s: GameState, d: DeptId, t: number, mods: ReturnType<typeof computeMods>): number {
  const c = unitCost(d, t, mods, s);
  return t === 0 ? c.vis.toNumber() : c.prev.toNumber() * unitValue(s, d, t - 1, mods);
}

/** Return-on-investment purchase policy: buy the best value/cost option, save up for it if close. */
function buyBest(s: GameState, mods: ReturnType<typeof computeMods>): void {
  // Cheap options (unit < 1% of VIS): spend up to 2% of VIS on each, like a human topping up.
  for (const d of DEPT_IDS) {
    if (!isTierUnlocked(s, d, 0)) continue;
    const c = unitCost(d, 0, mods, s).vis;
    if (c.mul(100).gte(s.vis)) continue;
    buy(s, d, 0, s.vis.mul(0.02).div(c).floor(), mods);
  }
  const skip = new Set<string>();
  for (let round = 0; round < 40; round++) {
    let best: { d: DeptId; t: number; score: number; cost: Decimal; afford: boolean } | null = null;
    const okrOwn = activeOkrs(s).filter((o) => o.goal.type === 'own' && !s.okrDone.includes(o.id)).map((o) => o.goal);
    for (const d of DEPT_IDS) {
      for (let t = 0; t < TIER_COUNT; t++) {
        if (!isTierUnlocked(s, d, t) || skip.has(d + t)) continue;
        const c = unitCost(d, t, mods, s);
        const n1 = s.depts[d].gens[0].owned;
        let gain = visRate(s, d, n1.add(chainUnits(s, d, t, mods)), mods).sub(visRate(s, d, n1, mods)).toNumber();
        if (okrOwn.some((g) => g.type === 'own' && g.dept === d && g.tier === t + 1)) gain = Math.max(gain, 1e-9) * 50;
        // Tier 1 costs VIS; higher tiers cost units of the tier below, each worth what it costs.
        const costVis = t === 0 ? c.vis.toNumber() : c.prev.toNumber() * unitValue(s, d, t - 1, mods);
        const score = gain / costVis;
        const afford = maxAffordable(s, d, t, mods).gt(0);
        if (!best || score > best.score) best = { d, t, score, cost: c.vis, afford };
      }
    }
    if (!best) return;
    if (best.afford) {
      const bulk = best.cost.mul(50).lt(s.vis);
      buy(s, best.d, best.t, bulk ? 'max' : 1, mods);
      if (bulk) skip.add(best.d + best.t);
      continue;
    }
    if (best.t > 0) {
      skip.add(best.d + best.t); // pay with lower-tier units: keep buying those first
      continue;
    }
    return; // tier 1 not affordable yet: save VIS for it
  }
}

interface Result {
  rankTimes: number[];
  final: GameState;
}

function run(style: 'active' | 'idle'): Result {
  const s = newGame(1234, 0);
  s.tutorialStep = 99;
  const rankTimes: number[] = [0];
  const endMs = HOURS * 3600_000;
  let wall = 0;
  const record = () => {
    simWall = wall;
    while (rankTimes.length <= s.rank) rankTimes.push(wall);
  };

  while (wall < endMs && s.rank < RANKS.length - 1) {
    const sessionMs = style === 'active' ? endMs : SESSION_MIN * 60_000;
    const sessionEnd = Math.min(endMs, wall + sessionMs);
    let sinceDecide = 0;
    while (wall < sessionEnd) {
      tick(s, STEP_MS);
      wall += STEP_MS;
      sinceDecide += STEP_MS;
      // A human taps roughly every 3 s while playing.
      if (sinceDecide >= 3000) {
        decide(s, true);
        sinceDecide = 0;
        record();
      }
    }
    if (style === 'idle' && wall < endMs) {
      const away = Math.min(GAP_MIN * 60_000, endMs - wall);
      applyOffline(s, away);
      wall += away;
      decide(s, true);
      record();
    }
  }
  return { rankTimes, final: s };
}

function report(style: 'active' | 'idle') {
  const t0 = Date.now();
  const { rankTimes, final } = run(style);
  const label = style === 'active' ? 'ACTIVE (always playing)' : `IDLE (${SESSION_MIN} min every ${GAP_MIN} min)`;
  console.log(`\n=== ${label}, ${HOURS} h simulated in ${((Date.now() - t0) / 1000).toFixed(1)} s ===`);
  for (let r = 1; r < rankTimes.length; r++) {
    const dt = rankTimes[r] - rankTimes[r - 1];
    console.log(`  ${RANKS[r].id.padEnd(18)} at ${formatDuration(rankTimes[r]).padStart(8)}   (+${formatDuration(dt)})`);
  }
  const s = final;
  const done = s.okrClaimed.length;
  console.log(`  now: ${RANKS[s.rank].id}, OKRs ${done}/${OKRS[s.rank].length}, VIS ${formatNumber(s.vis)}, insights ${s.insights}, cards ${Object.keys(s.cards).length}`);
  const pending = activeOkrs(s).filter((o) => !s.okrDone.includes(o.id));
  for (const o of pending) console.log(`    blocked by ${o.id} ${o.titleKey} ${JSON.stringify(o.goal)}`);
}

if (STYLE === 'both' || STYLE === 'active') report('active');
if (STYLE === 'both' || STYLE === 'idle') report('idle');
