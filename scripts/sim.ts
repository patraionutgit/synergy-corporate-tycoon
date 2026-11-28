/**
 * Balance simulator: plays the real engine (KPIs, folders, reviews) with the
 * reference player from scripts/policy.ts and prints when each year starts.
 *
 *   npm run sim                         idle style (10 min every 2 h) up to year 100
 *   npm run sim -- --style active       always playing, first 72 h
 *   npm run sim -- --hours 500
 *   npm run sim -- --verbose            log every KPI
 */
import { BALANCE } from '../src/content/balance';
import { okrsRequired } from '../src/content/okrs';
import { RANKS } from '../src/content/ranks';
import { activeOkrs, applyOffline, claimOkr, computeMods, formatDuration, formatNumber, newGame, promote, tick, visPerSec, type GameState } from '../src/engine';
import { GAP_MIN, STEP_MS, inSession, manage, yearHours } from './policy';

const args = process.argv.slice(2);
const arg = (name: string, def: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const STYLE = arg('style', 'idle') as 'idle' | 'active';
const HOURS = Number(arg('hours', STYLE === 'active' ? '72' : '2600'));
const VERBOSE = args.includes('--verbose');

const s: GameState = newGame(Number(arg('seed', '1234')), 0);
s.tutorialStep = 99;
let wall = 0;
let sinceDecide = 0;
const yearStart: number[] = [0, 0];

function decide(manual: boolean) {
  for (const o of activeOkrs(s)) if (claimOkr(s, o.id) && VERBOSE) console.log(`    ${formatDuration(wall).padStart(9)}  year ${s.years} ${o.id} ${o.titleKey}`);
  if (s.reviewReady) {
    promote(s);
    yearStart[s.years] = wall;
    return;
  }
  manage(s, manual, wall);
}

const t0 = Date.now();
const end = HOURS * 3600_000;
while (wall < end && s.years <= BALANCE.maxYear) {
  if (STYLE === 'active' || inSession(wall)) {
    tick(s, STEP_MS);
    wall += STEP_MS;
    sinceDecide += STEP_MS;
    if (sinceDecide >= 3000) {
      decide(true);
      sinceDecide = 0;
    }
  } else {
    const gap = GAP_MIN * 60_000;
    const to = Math.min(end, Math.ceil((wall + 1) / gap) * gap);
    if (to - wall >= 1000) applyOffline(s, to - wall);
    wall = to;
    decide(false);
  }
}

console.log(`\n=== ${STYLE === 'active' ? 'ACTIVE (always playing)' : 'IDLE (10 min every 2 h)'}, ${(wall / 3600_000).toFixed(0)} h simulated in ${((Date.now() - t0) / 1000).toFixed(0)} s ===`);
let planned = 0;
for (let y = 2; y < yearStart.length; y++) {
  planned += yearHours(y - 1);
  if (y <= 12 || y % 10 === 0 || y === yearStart.length - 1)
    console.log(
      `  year ${String(y).padStart(3)} (${RANKS[Math.min(11, BALANCE.rankStartYear.filter((x) => y >= x).length - 1)].id.padEnd(16)}) at ${formatDuration(yearStart[y]).padStart(9)}   planned ${formatDuration(planned * 3600_000).padStart(9)}`,
    );
}
console.log(
  `  now: year ${s.years}, KPIs ${s.okrClaimed.length}/${okrsRequired(s.years)}, VIS ${formatNumber(s.vis)} (+${formatNumber(visPerSec(s, computeMods(s)))}/s), insights ${s.insights}, CV levels ${Object.values(s.cvs).reduce((a, c) => a + c.level - 1, 0)}`,
);
for (const o of activeOkrs(s).filter((o) => !s.okrDone.includes(o.id))) console.log(`    open: ${o.id} ${JSON.stringify(o.goal)}`);
