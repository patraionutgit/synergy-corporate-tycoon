import type { DeptId } from './departments';
import { kpiStep } from './folders';
import { KPI_ROWS } from './kpis.generated';

/**
 * Objective types. The tables below only use three of them:
 *  - own:         have N units of a role (25 Interns, 50 Coordinators, 100 Programs)
 *  - produce:     produce N of a department's work this year (1M Coffee, 5M Coffee...)
 *  - genUpgrades: upgrade N CVs (any employee or manager CV of your choice)
 * The other goal types still work in the engine for future content.
 */
export type OkrGoal =
  | { type: 'produce'; dept: DeptId; amount: number }
  | { type: 'own'; dept: DeptId; tier: number; count: number }
  | { type: 'taps'; dept?: DeptId; count: number }
  | { type: 'earnVis'; amount: number }
  | { type: 'visRate'; amount: number }
  | { type: 'openPacks'; count: number }
  | { type: 'genUpgrades'; count: number }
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
 * The rows for years 1–100 live in kpis.generated.ts, written by `npm run gen-kpis`
 * (a reference player plays every year for its target time; the targets come
 * from what it reached, so every year is doable and the pace adds up to ~3 months).
 */
export type Row = ['own', DeptId, number, number] | ['produce', DeptId, number] | ['cv', number];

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

function toGoal(r: Row): { goal: OkrGoal; titleKey: string } {
  switch (r[0]) {
    case 'own':
      return { goal: { type: 'own', dept: r[1], tier: r[2], count: Math.max(1, Math.round(r[3])) }, titleKey: 'okr.own' };
    case 'produce':
      return { goal: { type: 'produce', dept: r[1], amount: niceRound(r[2]) }, titleKey: PRODUCE_TITLE[r[1]] };
    case 'cv':
      return { goal: { type: 'genUpgrades', count: r[1] }, titleKey: r[1] === 1 ? 'okr.genUpgradesOne' : 'okr.genUpgrades' };
  }
}

/** KPIs per year (index = year − 1). Years past the last one reuse the last list. */
export const OKRS: OkrConfig[][] = KPI_ROWS.map((rows, i) =>
  rows.map((row, j) => ({ id: `y${i + 1}_${j}`, year: i + 1, ...toGoal(row) })),
);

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

export function okrTarget(goal: OkrGoal): number {
  switch (goal.type) {
    case 'produce':
    case 'earnVis':
    case 'visRate':
      return goal.amount;
    default:
      return goal.count;
  }
}
