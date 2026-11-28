import type { DeptId } from './departments';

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

export interface OkrReward {
  insights: number;
  packs?: number;
  stockOptions?: number;
}

export interface OkrConfig {
  id: string;
  rank: number;
  /** i18n key of the title template; "{n}" is replaced with the formatted target. */
  titleKey: string;
  goal: OkrGoal;
  reward: OkrReward;
}

/**
 * Rows: ['own', dept, tier (1-based), count] · ['produce', dept, amount] · ['cv', count].
 * Departments open in order during a year (5M Coffee → Communications,
 * 1B Emails → Controlling, 1T Reports → Strategy, 1aa Slides → Meetings),
 * so goals of a department only make sense after its opening amount.
 */
type Row = ['own', DeptId, number, number] | ['produce', DeptId, number] | ['cv', number];

/**
 * OKRs per rank, in order. The first three unclaimed ones are active, and every
 * rank has OKR_EXTRA more than the promotion needs, so you always choose among
 * three. Targets are tuned with `npm run sim`.
 */
const TABLE: Row[][] = [
  // 0 Intern (year 1): Kitchen only until 5M Coffee opens Communications.
  [
    ['own', 'kitchen', 1, 25],
    ['produce', 'kitchen', 100_000],
    ['own', 'kitchen', 2, 25],
    ['cv', 1],
    ['produce', 'kitchen', 2e6],
    ['own', 'kitchen', 3, 10],
    ['cv', 2],
    ['produce', 'kitchen', 5e6],
  ],
  // 1 Junior Associate
  [
    ['own', 'kitchen', 2, 50],
    ['produce', 'kitchen', 5e6],
    ['own', 'comms', 1, 25],
    ['cv', 2],
    ['produce', 'comms', 1e6],
    ['own', 'kitchen', 3, 25],
    ['own', 'comms', 2, 10],
    ['produce', 'comms', 1e8],
  ],
  // 2 Associate
  [
    ['produce', 'kitchen', 5e7],
    ['own', 'kitchen', 3, 100],
    ['produce', 'comms', 1e9],
    ['cv', 3],
    ['own', 'comms', 3, 10],
    ['own', 'controlling', 1, 25],
    ['produce', 'controlling', 1e7],
    ['own', 'kitchen', 4, 10],
    ['produce', 'comms', 1e10],
  ],
  // 3 Senior Associate
  [
    ['produce', 'comms', 1e10],
    ['own', 'controlling', 2, 25],
    ['cv', 3],
    ['produce', 'controlling', 1e9],
    ['own', 'comms', 4, 10],
    ['own', 'controlling', 3, 10],
    ['produce', 'kitchen', 1e12],
    ['produce', 'controlling', 1e11],
    ['own', 'kitchen', 4, 50],
    ['cv', 4],
  ],
  // 4 Team Lead
  [
    ['produce', 'controlling', 1e12],
    ['own', 'strategy', 1, 25],
    ['produce', 'strategy', 1e6],
    ['cv', 4],
    ['own', 'controlling', 4, 10],
    ['own', 'strategy', 2, 25],
    ['produce', 'comms', 1e14],
    ['produce', 'strategy', 1e9],
    ['own', 'strategy', 3, 10],
    ['cv', 5],
  ],
  // 5 Manager
  [
    ['produce', 'strategy', 1e12],
    ['own', 'kitchen', 5, 1],
    ['produce', 'strategy', 1e15],
    ['own', 'meetings', 1, 25],
    ['produce', 'meetings', 1e6],
    ['cv', 5],
    ['own', 'meetings', 2, 25],
    ['produce', 'meetings', 1e9],
    ['own', 'strategy', 4, 10],
    ['own', 'meetings', 3, 10],
    ['produce', 'kitchen', 1e18],
    ['cv', 6],
  ],
  // 6 Senior Manager
  [
    ['own', 'comms', 5, 3],
    ['produce', 'meetings', 1e12],
    ['own', 'meetings', 4, 5],
    ['produce', 'strategy', 1e16],
    ['cv', 6],
    ['produce', 'kitchen', 1e20],
    ['own', 'strategy', 4, 25],
    ['own', 'meetings', 3, 25],
    ['produce', 'controlling', 1e18],
    ['own', 'meetings', 2, 100],
    ['produce', 'comms', 1e20],
    ['cv', 7],
  ],
  // 7 Director
  [
    ['own', 'controlling', 5, 3],
    ['produce', 'controlling', 1e21],
    ['own', 'meetings', 4, 25],
    ['produce', 'comms', 1e23],
    ['cv', 7],
    ['produce', 'meetings', 1e15],
    ['own', 'comms', 5, 25],
    ['own', 'kitchen', 5, 25],
    ['produce', 'strategy', 1e20],
    ['own', 'controlling', 4, 100],
    ['produce', 'kitchen', 1e24],
    ['cv', 8],
  ],
  // 8 VP
  [
    ['own', 'strategy', 5, 3],
    ['produce', 'strategy', 1e23],
    ['own', 'kitchen', 5, 50],
    ['produce', 'kitchen', 1e27],
    ['own', 'controlling', 5, 25],
    ['produce', 'meetings', 1e18],
    ['cv', 8],
    ['own', 'meetings', 4, 100],
    ['produce', 'comms', 1e27],
    ['own', 'strategy', 4, 250],
    ['produce', 'controlling', 1e25],
    ['own', 'comms', 5, 100],
    ['cv', 9],
    ['produce', 'meetings', 1e20],
  ],
  // 9 SVP
  [
    ['own', 'meetings', 5, 3],
    ['produce', 'meetings', 1e22],
    ['own', 'strategy', 5, 25],
    ['produce', 'controlling', 1e30],
    ['cv', 9],
    ['produce', 'strategy', 1e28],
    ['own', 'comms', 5, 250],
    ['own', 'meetings', 4, 250],
    ['produce', 'kitchen', 1e32],
    ['own', 'kitchen', 5, 100],
    ['produce', 'comms', 1e31],
    ['own', 'controlling', 5, 100],
    ['cv', 10],
    ['produce', 'meetings', 1e25],
  ],
  // 10 C-Level
  [
    ['own', 'meetings', 5, 25],
    ['produce', 'comms', 1e36],
    ['own', 'controlling', 5, 250],
    ['produce', 'meetings', 1e28],
    ['cv', 10],
    ['produce', 'strategy', 1e33],
    ['own', 'strategy', 5, 100],
    ['own', 'kitchen', 5, 250],
    ['produce', 'kitchen', 1e38],
    ['produce', 'controlling', 1e35],
    ['own', 'meetings', 5, 100],
    ['own', 'comms', 5, 500],
    ['cv', 11],
    ['produce', 'meetings', 1e31],
    ['produce', 'strategy', 1e36],
    ['produce', 'comms', 1e40],
  ],
  // 11 CEO
  [
    ['produce', 'comms', 1e42],
    ['own', 'comms', 5, 1000],
    ['produce', 'meetings', 1e34],
    ['cv', 11],
    ['produce', 'strategy', 1e40],
    ['own', 'strategy', 5, 500],
    ['own', 'meetings', 5, 250],
    ['produce', 'kitchen', 1e45],
    ['produce', 'controlling', 1e42],
    ['own', 'controlling', 5, 500],
    ['own', 'kitchen', 5, 500],
    ['cv', 12],
    ['produce', 'meetings', 1e36],
    ['own', 'meetings', 5, 500],
    ['produce', 'strategy', 1e44],
    ['produce', 'comms', 1e46],
  ],
];

/** Balancing knobs per rank (index = rank): multiply produce amounts and unit counts. */
export const AMOUNT_SCALE = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
export const COUNT_SCALE = [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];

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

function toGoal(r: Row, rank: number): { goal: OkrGoal; titleKey: string } {
  const a = AMOUNT_SCALE[rank] ?? 1;
  const c = COUNT_SCALE[rank] ?? 1;
  switch (r[0]) {
    case 'own':
      return { goal: { type: 'own', dept: r[1], tier: r[2], count: Math.max(1, Math.round(r[3] * c)) }, titleKey: 'okr.own' };
    case 'produce':
      return { goal: { type: 'produce', dept: r[1], amount: niceRound(r[2] * a) }, titleKey: PRODUCE_TITLE[r[1]] };
    case 'cv':
      return { goal: { type: 'genUpgrades', count: r[1] }, titleKey: r[1] === 1 ? 'okr.genUpgradesOne' : 'okr.genUpgrades' };
  }
}

function rewardFor(rank: number, index: number): OkrReward {
  const reward: OkrReward = { insights: 10 + rank * 8 + index * 2 };
  if (index % 3 === 2) reward.packs = 1;
  if (index % 4 === 3) reward.stockOptions = 1 + Math.floor(rank / 3);
  return reward;
}

export const OKRS: OkrConfig[][] = TABLE.map((rows, rank) =>
  rows.map((row, i) => ({ id: `r${rank}_${i}`, rank, ...toGoal(row, rank), reward: rewardFor(rank, i) })),
);

export const ACTIVE_OKR_SLOTS = 3;
/** Each rank lists this many OKRs more than the promotion needs, so three stay open to choose from. */
export const OKR_EXTRA = 2;

/** OKRs to claim before the Annual Performance Review (promotion). */
export function okrsRequired(rank: number): number {
  return OKRS[Math.min(rank, OKRS.length - 1)].length - OKR_EXTRA;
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
