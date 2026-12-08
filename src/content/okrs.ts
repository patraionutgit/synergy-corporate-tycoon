import { D, ONE, dmax, type Decimal, type DecimalSource } from '../engine/decimal';
import type { DeptId } from './departments';
import { folderInsightScale, kpiStep } from './folders';
import { KPI_ROWS } from './kpis.generated';

/**
 * Objective types. The tables below only use three of them:
 *  - own:         have N units of a role (25 Interns, 50 Coordinators, 100 Programs)
 *  - produce:     produce N of a department's work this year (1M Coffee, 5M Coffee...)
 *  - genUpgrades: upgrade N CVs (any employee or manager CV of your choice)
 * The other goal types still work in the engine for future content.
 */
export type OkrGoal =
  | { type: 'produce'; dept: DeptId; amount: Decimal }
  | { type: 'own'; dept: DeptId; tier: number; count: Decimal }
  | { type: 'taps'; dept?: DeptId; count: number }
  | { type: 'earnVis'; amount: number }
  | { type: 'visRate'; amount: number }
  | { type: 'openPacks'; count: number }
  | { type: 'genUpgrades'; count: number }
  | { type: 'earnInsights'; amount: number }
  | { type: 'openFolders'; count: number }
  | { type: 'events'; count: number };

export interface OkrConfig {
  id: string;
  year: number;
  /** i18n key of the title template; "{n}" is replaced with the formatted target. */
  titleKey: string;
  goal: OkrGoal;
}

/**
 * Rows: ['own', dept, tier (1-based), count] · ['produce', dept, amount] · ['cv', count].
 * The rows for years 1–200 live in kpis.generated.ts, written by `npm run gen-kpis`
 * (a reference player plays every year for its target time; the targets come
 * from what it reached, so every year is doable and the pace adds up to ~3 months).
 */
/** Huge amounts (past ~1e300) are written as strings like '4.1e450'. */
export type Row = ['own', DeptId, number, number | string] | ['produce', DeptId, number | string] | ['cv', number];

const PRODUCE_TITLE: Record<DeptId, string> = {
  kitchen: 'okr.coffeesBefore9',
  comms: 'okr.sendEmails',
  controlling: 'okr.fileReports',
  strategy: 'okr.slidesProduced',
  meetings: 'okr.meetingHours',
};

/** Rounds to 2 significant digits so titles read "Send 25B Emails", not "Send 24.7B". */
function niceRound(n: number): number {
  return n < 100 ? Math.round(n) : Number(n.toPrecision(2));
}

/** niceRound for amounts past what a JS number holds. */
function niceRoundD(n: DecimalSource): Decimal {
  const d = D(n);
  return d.lt(100) ? d.round() : D(d.toPrecision(2));
}

function toGoal(r: Row): { goal: OkrGoal; titleKey: string } {
  switch (r[0]) {
    case 'own':
      return { goal: { type: 'own', dept: r[1], tier: r[2], count: dmax(ONE, D(r[3]).round()) }, titleKey: 'okr.own' };
    case 'produce':
      return { goal: { type: 'produce', dept: r[1], amount: niceRoundD(r[2]) }, titleKey: PRODUCE_TITLE[r[1]] };
    case 'cv':
      return { goal: { type: 'genUpgrades', count: r[1] }, titleKey: r[1] === 1 ? 'okr.genUpgradesOne' : 'okr.genUpgrades' };
  }
}

/**
 * The yearly quest: every year has one, rotating between collecting Insights,
 * opening folders and upgrading CVs.
 *  - Folders: 1 below year 20, 2 below 40, 3 below 60, 4 below 80, then 5.
 *  - CV upgrades: 2 below year 30, 3 below 50, 4 below 80, then 5.
 *  - Insights: 150, growing with years like folder Insights do.
 */
export function yearQuest(year: number): { goal: OkrGoal; titleKey: string } {
  switch (year % 3) {
    case 1: {
      const count = Math.min(5, Math.floor(year / 20) + 1);
      return { goal: { type: 'openFolders', count }, titleKey: count === 1 ? 'okr.openFoldersOne' : 'okr.openFolders' };
    }
    case 2: {
      const count = year < 30 ? 2 : year < 50 ? 3 : year < 80 ? 4 : 5;
      return { goal: { type: 'genUpgrades', count }, titleKey: 'okr.genUpgrades' };
    }
    default:
      return { goal: { type: 'earnInsights', amount: niceRound(150 * folderInsightScale(year)) }, titleKey: 'okr.earnInsights' };
  }
}

/**
 * KPIs per year (index = year − 1). Years past the last one reuse the last list.
 * The generated CV-upgrade KPI becomes the yearly quest (same id); in a year
 * without one, the third KPI does.
 */
export const OKRS: OkrConfig[][] = KPI_ROWS.map((rows, i) => {
  const year = i + 1;
  const list: OkrConfig[] = rows.map((row, j) => ({ id: `y${year}_${j}`, year, ...toGoal(row) }));
  const cv = rows.findIndex((r) => r[0] === 'cv');
  const at = cv >= 0 ? cv : Math.min(2, list.length - 1);
  list[at] = { ...list[at], ...yearQuest(year) };
  return list;
});

export function yearKpis(years: number): OkrConfig[] {
  return OKRS[Math.max(0, Math.min(years, OKRS.length) - 1)];
}

export const ACTIVE_OKR_SLOTS = 3;
/** Each year lists this many KPIs more than the review needs, so three stay open to choose from. */
export const OKR_EXTRA = 2;

/**
 * KPIs to meet before the Annual Performance Review: 6 a year, 8 from year 10,
 * 12 from year 25... (KPI_STEPS), capped so OKR_EXTRA spare ones stay in the year's list.
 */
export function okrsRequired(years: number): number {
  return Math.min(kpiStep(years).kpis, yearKpis(years).length - OKR_EXTRA);
}

export function okrTarget(goal: OkrGoal): Decimal {
  switch (goal.type) {
    case 'produce':
    case 'earnVis':
    case 'visRate':
    case 'earnInsights':
      return D(goal.amount);
    default:
      return D(goal.count);
  }
}
