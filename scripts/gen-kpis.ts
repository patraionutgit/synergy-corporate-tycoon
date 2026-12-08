/**
 * Writes src/content/kpis.generated.ts: the KPI list of every year, 1 to 200.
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
import { DEPT_IDS, type DeptId } from '../src/content/departments';
import { FOLDER_CVS, FOLDER_INSIGHTS, folderInsightScale, kpiStep, type FolderKind } from '../src/content/folders';
import type { Row } from '../src/content/okrs';
import { D, type Decimal } from '../src/engine/decimal';
import { applyOffline, createRng, drawCvs, drawGoldCvs, newGame, nextFloat, nextInt, promote, tick, type GameState } from '../src/engine';
import { STEP_MS, inSession, manage, yearHours } from './policy';

const YEARS = BALANCE.maxYear;
const STRETCH = Number(process.env.KPI_STRETCH ?? 1);
/** Share of what the reference player reached that a KPI asks for (own / produce). */
const OWN_SHARE = Number(process.env.KPI_OWN ?? 0.9);
const PRODUCE_SHARE = Number(process.env.KPI_PRODUCE ?? 0.9);
/**
 * How much longer than the planned year time the reference player plays before
 * the KPI targets are read. Real players snowball (a year met early means more
 * folders and CVs per hour), most of all late in the game, so late years need
 * far bigger targets. Tuned with `npm run sim`: year 100 in about 82 days, close to the planned curve all the way (very sensitive: x1.35 on every step gave 187 days).
 */
const STRETCH_STEPS: [number, number][] = JSON.parse(process.env.KPI_STRETCH_STEPS ?? '[[1,1]]');
function stretchFor(year: number): number {
  let v = STRETCH;
  for (const [from, s] of STRETCH_STEPS) if (year >= from) v = s;
  return v;
}

interface Snapshot {
  produced: Record<DeptId, Decimal>;
  owned: { dept: DeptId; tier: number; n: Decimal }[];
  cvUps: number;
}

function snapshot(s: GameState): Snapshot {
  const produced = Object.fromEntries(DEPT_IDS.map((d) => [d, s.stats.produced[d]])) as Record<DeptId, Decimal>;
  const owned = DEPT_IDS.flatMap((dept) =>
    s.depts[dept].gens.map((g, tier) => ({ dept, tier, n: g.owned.floor() })).filter((o) => o.n.gte(5)),
  );
  return { produced, owned, cvUps: s.stats.genUpgrades };
}

/** Two significant digits, so titles read "Send 25B Emails"; past 1e300 a string like '4.1e450' (a JS number would overflow). */
function nice(n: Decimal): number | string {
  if (n.lt(100)) return Math.max(1, Math.floor(n.toNumber()));
  const p = n.toPrecision(2);
  return n.lt(1e300) ? Number(p) : p.replace('e+', 'e');
}

const PATTERN: ('own' | 'produce' | 'cv')[] = ['own', 'produce', 'own', 'cv', 'produce', 'own', 'produce', 'own', 'cv', 'produce'];

/**
 * Departments take turns: each KPI goes to the open department used least so far
 * this year (the older one first on a tie), so a year starts with Coffee, Emails
 * and the rest, and the newest department comes last.
 */
function nextDept(candidates: DeptId[], deptUse: Map<DeptId, number>): DeptId | undefined {
  return [...candidates].sort((a, b) => (deptUse.get(a) ?? 0) - (deptUse.get(b) ?? 0) || DEPT_IDS.indexOf(a) - DEPT_IDS.indexOf(b))[0];
}

function rowFrom(snap: Snapshot, j: number, used: Set<string>, deptUse: Map<DeptId, number>): Row {
  let type = PATTERN[j % PATTERN.length];
  // CV upgrades depend on lucky cards: keep these small (headhunting can always finish them).
  if (type === 'cv' && snap.cvUps < 2) type = 'produce';
  if (type === 'cv') return ['cv', Math.min(3, Math.max(1, Math.floor(snap.cvUps / 2)))];
  if (type === 'own' && snap.owned.length) {
    const ownDepts = [...new Set(snap.owned.map((o) => o.dept))];
    const dept = nextDept(ownDepts, deptUse)!;
    // In that department: the deepest role not asked for yet this year.
    const inDept = snap.owned.filter((o) => o.dept === dept).sort((a, b) => b.tier - a.tier);
    const pick = inDept.find((o) => !used.has(`own:${o.dept}:${o.tier}`)) ?? inDept[0];
    used.add(`own:${pick.dept}:${pick.tier}`);
    deptUse.set(dept, (deptUse.get(dept) ?? 0) + 1);
    return ['own', pick.dept, pick.tier + 1, nice(pick.n.mul(OWN_SHARE))];
  }
  const depts = DEPT_IDS.filter((d) => snap.produced[d].gte(100));
  const dept = nextDept(depts, deptUse) ?? 'kitchen';
  used.add(`produce:${dept}`);
  deptUse.set(dept, (deptUse.get(dept) ?? 0) + 1);
  return ['produce', dept, nice(D(100).max(snap.produced[dept].mul(PRODUCE_SHARE)))];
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
  const T = yearHours(year) * 3600_000 * stretchFor(year);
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
  const deptUse = new Map<DeptId, number>();
  let claimed = 0;
  points.forEach(({ f, required }, j) => {
    playUntil(start + f * T);
    rows.push(rowFrom(snapshot(s), j, used, deptUse));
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
