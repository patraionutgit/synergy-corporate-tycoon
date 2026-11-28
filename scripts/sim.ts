/**
 * Balance simulator: plays the real engine with a greedy "optimal-ish" policy
 * and prints the time to reach each rank.
 *
 *   npm run sim                      72 h, both play styles
 *   npm run sim -- --hours 24
 *   npm run sim -- --style active    always playing
 *   npm run sim -- --style idle      10 min sessions every 2 h, offline in between
 */
import { CVS } from '../src/content/cvs';
import { DEPT_IDS, TIER_COUNT } from '../src/content/departments';
import { okrsRequired } from '../src/content/okrs';
import { RANKS } from '../src/content/ranks';
import {
  activeOkrs,
  applyOffline,
  buy,
  bulkCost,
  maxAffordable,
  canOpenPack,
  chooseEvent,
  claimOkr,
  computeMods,
  formatDuration,
  formatNumber,
  isTierUnlocked,
  newGame,
  openPack,
  promote,
  tapGenerator,
  tick,
  unlockTier,
  upgradeCv,
  upgradeVision,
  visPerSec,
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
const VERBOSE = args.includes('--verbose');
let simWall = 0;
let decisions = 0;

/**
 * One "player decision": claim letters, promote, answer events, open packs,
 * upgrade CVs and Vision, tap, then hire (higher tiers first, paid in units;
 * tier 1 with VIS, cheapest first).
 */
function decide(s: GameState, manual: boolean): void {
  for (const o of activeOkrs(s)) if (claimOkr(s, o.id) && VERBOSE) console.log(`    ${formatDuration(simWall).padStart(8)}  ${o.id} ${o.titleKey}`);
  if (s.reviewReady && promote(s)) return;
  let mods = computeMods(s);
  if (s.event) chooseEvent(s, s.event.id === 'replyAllStorm' ? 'mute' : s.event.id === 'uselessMeeting' ? 'attend' : 'sprint', mods);
  while (canOpenPack(s)) openPack(s);
  for (const c of CVS) while (upgradeCv(s, c.id));
  // Unlock the next role as soon as the saved work allows, then Vision.
  for (const d of DEPT_IDS) for (let t = 1; t < TIER_COUNT; t++) unlockTier(s, d, t);
  for (const d of DEPT_IDS) for (let i = 0; i < 50 && upgradeVision(s, d); i++);
  mods = computeMods(s);
  // Manual generators (no CV yet) only work when tapped: tap every team each decision.
  if (manual) for (const d of DEPT_IDS) for (let t = 0; t < TIER_COUNT; t++) tapGenerator(s, d, t, mods);
  // Tiers 2+ are paid with units of the tier below, which would otherwise keep producing.
  // A sensible player converts about once a minute and keeps at least half of the lower tier.
  decisions++;
  if (!manual || decisions % 20 === 0) {
    for (let t = TIER_COUNT - 1; t >= 1; t--) {
      for (const d of DEPT_IDS) {
        if (!isTierUnlocked(s, d, t)) continue;
        const lower = s.depts[d].gens[t - 1].owned;
        let n = maxAffordable(s, d, t, mods);
        while (n.gt(0) && bulkCost(s, d, t, n, mods).gt(lower.mul(0.5))) n = n.mul(0.7).floor();
        if (n.gt(0)) buy(s, d, t, n, mods);
      }
    }
  }
  // Every unit costs 1 VIS: spend what is left on tier 1, split between the open departments.
  const open = DEPT_IDS.filter((d) => isTierUnlocked(s, d, 0));
  open.forEach((d, i) => buy(s, d, 0, maxAffordable(s, d, 0, mods, 1 / (open.length - i)), mods));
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
  console.log(`  now: ${RANKS[s.rank].id}, OKRs ${done}/${okrsRequired(s.rank)}, VIS ${formatNumber(s.vis)} (+${formatNumber(visPerSec(s, computeMods(s)))}/s), insights ${s.insights}, CV upgrades ${Object.values(s.cvs).reduce((a, c) => a + c.level - 1, 0)}`);
  const pending = activeOkrs(s).filter((o) => !s.okrDone.includes(o.id));
  for (const o of pending) console.log(`    blocked by ${o.id} ${o.titleKey} ${JSON.stringify(o.goal)}`);
}

if (STYLE === 'both' || STYLE === 'active') report('active');
if (STYLE === 'both' || STYLE === 'idle') report('idle');
