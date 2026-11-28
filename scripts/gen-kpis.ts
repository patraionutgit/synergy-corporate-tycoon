/**
 * Writes src/content/kpis.generated.ts: the KPI list of every year, 1 to 100.
 *
 *   npm run gen-kpis
 *
 * The reference player (scripts/policy.ts) plays each year for its target time
 * (yearHours: ~3 months in total, 10 minutes every 2 hours). It gets a folder
 * every time it would have met a KPI, and the KPI targets are read from what it
 * had reached at those moments. So every year is doable by a real player at
 * about that pace, and later years automatically ask for the deeper roles and
 * departments that the CVs collected so far make reachable.
 */
import fs from 'node:fs';
import { BALANCE } from '../src/content/balance';
import { DEPT_IDS, TIER_COUNT, type DeptId } from '../src/content/departments';
import { FOLDER_CVS, FOLDER_INSIGHTS, folderInsightScale, kpiStep, type FolderKind } from '../src/content/folders';
import type { Row } from '../src/content/okrs';
import { applyOffline, createRng, drawCvs, drawGoldCvs, newGame, nextFloat, nextInt, promote, tick, type GameState } from '../src/engine';
import { STEP_MS, inSession, manage, yearHours } from './policy';

const YEARS = BALANCE.maxYear;
const STRETCH = 1.3;

interface Snapshot {
  produced: Record<DeptId, number>;
  owned: { dept: DeptId; tier: number; n: number }[];
  cvUps: number;
}

function snapshot(s: GameState): Snapshot {
  const produced = Object.fromEntries(DEPT_IDS.map((d) => [d, s.stats.produced[d].toNumber()])) as Record<DeptId, number>;
  const owned = DEPT_IDS.flatMap((dept) =>
    s.depts[dept].gens.map((g, tier) => ({ dept, tier, n: g.owned.floor().toNumber() })).filter((o) => o.n >= 5),
  );
  return { produced, owned, cvUps: s.stats.genUpgrades };
}

/** Two significant digits, so titles read "Send 25B Emails". */
const nice = (n: number) => (n < 100 ? Math.max(1, Math.floor(n)) : Number(n.toPrecision(2)));

const PATTERN: ('own' | 'produce' | 'cv')[] = ['own', 'produce', 'own', 'cv', 'produce', 'own', 'produce', 'own', 'cv', 'produce'];

function rowFrom(snap: Snapshot, j: number, used: Set<string>): Row {
  let type = PATTERN[j % PATTERN.length];
  // CV upgrades depend on lucky cards: keep these small (headhunting can always finish them).
  if (type === 'cv' && snap.cvUps < 2) type = 'produce';
  if (type === 'cv') return ['cv', Math.min(3, Math.max(1, Math.floor(snap.cvUps / 2)))];
  if (type === 'own' && snap.owned.length) {
    const byDepth = [...snap.owned].sort((a, b) => DEPT_IDS.indexOf(b.dept) * TIER_COUNT + b.tier - (DEPT_IDS.indexOf(a.dept) * TIER_COUNT + a.tier));
    const pick = byDepth.find((o) => !used.has(`own:${o.dept}:${o.tier}`)) ?? byDepth[j % Math.min(3, byDepth.length)];
    used.add(`own:${pick.dept}:${pick.tier}`);
    return ['own', pick.dept, pick.tier + 1, nice(pick.n * 0.6)];
  }
  const depts = DEPT_IDS.filter((d) => snap.produced[d] >= 100).reverse();
  const dept = depts.find((d) => !used.has(`produce:${d}`)) ?? depts[j % Math.max(1, Math.min(2, depts.length))] ?? 'kitchen';
  used.add(`produce:${dept}`);
  return ['produce', dept, nice(Math.max(100, snap.produced[dept] * 0.5))];
}

/** Gives a folder the way opening a met KPI does. */
function grantFolder(s: GameState, kind: FolderKind): void {
  const [lo, hi] = FOLDER_INSIGHTS[kind];
  s.insights += Math.round(nextInt(s.rng, lo, hi) * folderInsightScale(s.years));
  if (kind === 'gold') drawGoldCvs(s, FOLDER_CVS.gold);
  else drawCvs(s, FOLDER_CVS.normal);
}

const s = newGame(2026, 0);
s.tutorialStep = 99;
const pick = createRng(7);
let wall = 0;
let sinceDecide = 0;
const out: Row[][] = [];
const t0 = Date.now();

/** Plays from the current wall time up to `until` (ms) like the reference player. */
function playUntil(until: number): void {
  while (wall < until) {
    if (inSession(wall)) {
      tick(s, STEP_MS);
      wall += STEP_MS;
      sinceDecide += STEP_MS;
      if (sinceDecide >= 3000) {
        manage(s, true, wall);
        sinceDecide = 0;
      }
    } else {
      const gap = 120 * 60_000;
      const nextSession = Math.ceil((wall + 1) / gap) * gap;
      const to = Math.min(until, nextSession);
      if (to - wall >= 1000) applyOffline(s, to - wall);
      wall = to;
      manage(s, false, wall);
    }
  }
}

for (let year = 1; year <= YEARS; year++) {
  const start = wall;
  // The player only needs the easiest of the list, so the targets stretch a bit past the year's time.
  const T = yearHours(year) * 3600_000 * STRETCH;
  const { kpis: R, gold: G } = kpiStep(year);
  // KPI difficulty points: the R required ones spread over the year, plus 2 spares in between.
  const points = [
    ...Array.from({ length: R }, (_, i) => ({ f: (i + 1) / R, required: true })),
    { f: 0.5, required: false },
    { f: 0.85, required: false },
  ].sort((a, b) => a.f - b.f);
  const goldSlots = new Set<number>();
  while (goldSlots.size < G) goldSlots.add(Math.floor(nextFloat(pick) * R));
  const rows: Row[] = [];
  const used = new Set<string>();
  let claimed = 0;
  points.forEach(({ f, required }, j) => {
    playUntil(start + f * T);
    rows.push(rowFrom(snapshot(s), j, used));
    // The required ones give their folder as the player meets them.
    if (required) {
      grantFolder(s, goldSlots.has(claimed) ? 'gold' : 'normal');
      claimed++;
    }
  });
  out.push(rows);
  const depts = DEPT_IDS.filter((d) => s.stats.produced[d].gt(0)).length;
  const deepest = Math.max(...DEPT_IDS.flatMap((d) => s.depts[d].gens.map((g, t) => (g.owned.gt(0) ? t + 1 : 0))));
  if (year % 5 === 0 || year <= 10)
    console.log(
      `year ${String(year).padStart(3)}  ${(wall / 3600_000).toFixed(0).padStart(5)} h  depts ${depts}  deepest role ${deepest}  CV levels ${Object.values(s.cvs).reduce((a, c) => a + c.level - 1, 0)}  ${rows.length} KPIs`,
    );
  s.reviewReady = true;
  promote(s);
}

const fmt = (v: unknown) => (typeof v === 'number' ? (v >= 1e6 ? v.toExponential(1).replace('e+', 'e') : String(v)) : `'${v}'`);
const body = out.map((rows, i) => `  // Year ${i + 1}\n  [\n${rows.map((r) => `    [${r.map(fmt).join(', ')}],`).join('\n')}\n  ],`).join('\n');
fs.writeFileSync(
  'src/content/kpis.generated.ts',
  `// Generated by \`npm run gen-kpis\` (scripts/gen-kpis.ts). Do not edit by hand: change the generator and run it again.\nimport type { Row } from './okrs';\n\nexport const KPI_ROWS: Row[][] = [\n${body}\n];\n`,
);
console.log(`wrote ${out.length} years in ${((Date.now() - t0) / 1000).toFixed(0)} s, ${(wall / 3600_000 / 24).toFixed(0)} days of play`);
