import type { DeptId } from './departments';

export type OkrGoal =
  | { type: 'produce'; dept: DeptId; amount: number }
  | { type: 'own'; dept: DeptId; tier: number; count: number }
  | { type: 'present'; dept?: DeptId; count: number }
  | { type: 'earnVis'; amount: number }
  | { type: 'bigPresent'; amount: number }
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

type Row =
  | ['produce', DeptId, number, string]
  | ['own', DeptId, number, number, string]
  | ['present', DeptId | null, number, string]
  | ['earnVis', number, string]
  | ['bigPresent', number, string]
  | ['openPacks', number, string]
  | ['genUpgrades', number, string]
  | ['events', number, string];

/**
 * OKRs per rank, in order. The first three unclaimed ones are active.
 * Targets are tuned with `npm run sim`.
 */
const TABLE: Row[][] = [
  // 0 Intern (first promotion target: 10–15 minutes)
  [
    ['own', 'kitchen', 1, 5, 'okr.hireInterns'],
    ['present', null, 5, 'okr.presentTimes'],
    ['produce', 'comms', 2_000, 'okr.sendEmails'],
    ['own', 'comms', 2, 3, 'okr.employSeniors'],
    ['earnVis', 4_000, 'okr.earnVis'],
    ['own', 'kitchen', 3, 1, 'okr.launchProgram'],
  ],
  // 1 Junior Associate
  [
    ['present', null, 3, 'okr.meetingAboutMeetings'],
    ['produce', 'comms', 200_000, 'okr.sendEmails'],
    ['own', 'controlling', 1, 25, 'okr.hireAnalysts'],
    ['own', 'comms', 3, 10, 'okr.employTeamLeads'],
    ['produce', 'controlling', 50_000, 'okr.fileReports'],
    ['bigPresent', 2_000, 'okr.bigPresent'],
    ['earnVis', 400_000, 'okr.earnVis'],
    ['own', 'kitchen', 2, 50, 'okr.hireCoordinators'],
  ],
  // 2 Associate
  [
    ['own', 'strategy', 1, 10, 'okr.hireInternalConsultants'],
    ['produce', 'strategy', 80, 'okr.deckNobodyReads'],
    ['produce', 'kitchen', 3_000_000, 'okr.coffeesBefore9'],
    ['genUpgrades', 3, 'okr.genUpgrades'],
    ['own', 'controlling', 3, 5, 'okr.employBusinessPartners'],
    ['openPacks', 1, 'okr.openPacks'],
    ['earnVis', 50_000_000, 'okr.earnVis'],
    ['own', 'comms', 4, 2, 'okr.employManagers'],
  ],
  // 3 Senior Associate
  [
    ['produce', 'comms', 5e10, 'okr.sendEmails'],
    ['own', 'strategy', 2, 25, 'okr.hireExternalConsultants'],
    ['events', 2, 'okr.events'],
    ['produce', 'controlling', 1e9, 'okr.fileReports'],
    ['own', 'kitchen', 4, 3, 'okr.universityPartnerships'],
    ['bigPresent', 5_000_000, 'okr.bigPresent'],
    ['own', 'strategy', 3, 5, 'okr.hireConsultingFirms'],
    ['genUpgrades', 8, 'okr.genUpgrades'],
    ['produce', 'strategy', 1e7, 'okr.slidesProduced'],
    ['earnVis', 3e9, 'okr.earnVis'],
  ],
  // 4 Team Lead
  [
    ['own', 'comms', 4, 25, 'okr.employManagers'],
    ['produce', 'kitchen', 1e12, 'okr.coffeesBefore9'],
    ['present', 'strategy', 40, 'okr.presentStrategy'],
    ['own', 'controlling', 4, 10, 'okr.centersOfExcellence'],
    ['produce', 'strategy', 1e10, 'okr.slidesProduced'],
    ['openPacks', 2, 'okr.openPacks'],
    ['own', 'strategy', 4, 3, 'okr.hireBigFour'],
    ['events', 4, 'okr.events'],
    ['bigPresent', 1e9, 'okr.bigPresent'],
    ['earnVis', 4e11, 'okr.earnVis'],
  ],
  // 5 Manager
  [
    ['own', 'meetings', 1, 10, 'okr.dailyStandups'],
    ['produce', 'meetings', 1_000, 'okr.meetingHours'],
    ['produce', 'comms', 1e16, 'okr.sendEmails'],
    ['own', 'kitchen', 5, 1, 'okr.coffeeMachine'],
    ['own', 'meetings', 2, 25, 'okr.weeklySyncs'],
    ['genUpgrades', 15, 'okr.genUpgrades'],
    ['present', 'meetings', 50, 'okr.presentMeetings'],
    ['own', 'meetings', 3, 10, 'okr.workshops'],
    ['events', 6, 'okr.events'],
    ['produce', 'controlling', 1e15, 'okr.fileReports'],
    ['bigPresent', 1e11, 'okr.bigPresent'],
    ['earnVis', 5e13, 'okr.earnVis'],
  ],
  // 6 Senior Manager
  [
    ['own', 'comms', 5, 3, 'okr.employDirectors'],
    ['produce', 'meetings', 1e9, 'okr.meetingHours'],
    ['own', 'meetings', 4, 5, 'okr.offsites'],
    ['produce', 'strategy', 1e16, 'okr.slidesProduced'],
    ['openPacks', 3, 'okr.openPacks'],
    ['produce', 'kitchen', 1e18, 'okr.coffeesBefore9'],
    ['own', 'strategy', 4, 25, 'okr.hireBigFour'],
    ['events', 8, 'okr.events'],
    ['genUpgrades', 25, 'okr.genUpgrades'],
    ['present', null, 500, 'okr.presentTimes'],
    ['bigPresent', 1e13, 'okr.bigPresent'],
    ['earnVis', 1e16, 'okr.earnVis'],
  ],
  // 7 Director
  [
    ['own', 'controlling', 5, 3, 'okr.offshore'],
    ['produce', 'controlling', 1e21, 'okr.fileReports'],
    ['own', 'meetings', 4, 25, 'okr.offsites'],
    ['produce', 'comms', 1e24, 'okr.sendEmails'],
    ['openPacks', 3, 'okr.openPacks'],
    ['produce', 'meetings', 1e14, 'okr.meetingHours'],
    ['own', 'comms', 5, 25, 'okr.employDirectors'],
    ['events', 10, 'okr.events'],
    ['genUpgrades', 35, 'okr.genUpgrades'],
    ['present', 'meetings', 300, 'okr.presentMeetings'],
    ['bigPresent', 1e16, 'okr.bigPresent'],
    ['earnVis', 1e19, 'okr.earnVis'],
  ],
  // 8 VP
  [
    ['own', 'strategy', 5, 3, 'okr.transformationOffice'],
    ['produce', 'strategy', 1e24, 'okr.slidesProduced'],
    ['own', 'kitchen', 5, 25, 'okr.coffeeMachine'],
    ['produce', 'kitchen', 1e27, 'okr.coffeesBefore9'],
    ['own', 'controlling', 5, 25, 'okr.offshore'],
    ['produce', 'meetings', 1e19, 'okr.meetingHours'],
    ['openPacks', 4, 'okr.openPacks'],
    ['events', 12, 'okr.events'],
    ['genUpgrades', 45, 'okr.genUpgrades'],
    ['present', null, 2_000, 'okr.presentTimes'],
    ['own', 'meetings', 3, 500, 'okr.workshops'],
    ['produce', 'comms', 1e30, 'okr.sendEmails'],
    ['bigPresent', 1e20, 'okr.bigPresent'],
    ['earnVis', 1e23, 'okr.earnVis'],
  ],
  // 9 SVP
  [
    ['own', 'meetings', 5, 3, 'okr.boardRetreat'],
    ['produce', 'meetings', 1e25, 'okr.meetingHours'],
    ['own', 'strategy', 5, 25, 'okr.transformationOffice'],
    ['produce', 'controlling', 1e33, 'okr.fileReports'],
    ['openPacks', 4, 'okr.openPacks'],
    ['produce', 'strategy', 1e32, 'okr.slidesProduced'],
    ['own', 'comms', 5, 100, 'okr.employDirectors'],
    ['events', 15, 'okr.events'],
    ['genUpgrades', 55, 'okr.genUpgrades'],
    ['present', 'meetings', 1_000, 'okr.presentMeetings'],
    ['produce', 'kitchen', 1e36, 'okr.coffeesBefore9'],
    ['own', 'kitchen', 5, 100, 'okr.coffeeMachine'],
    ['bigPresent', 1e24, 'okr.bigPresent'],
    ['earnVis', 1e27, 'okr.earnVis'],
  ],
  // 10 C-Level
  [
    ['own', 'meetings', 5, 25, 'okr.boardRetreat'],
    ['produce', 'comms', 1e40, 'okr.sendEmails'],
    ['own', 'controlling', 5, 100, 'okr.offshore'],
    ['produce', 'meetings', 1e32, 'okr.meetingHours'],
    ['openPacks', 5, 'okr.openPacks'],
    ['produce', 'strategy', 1e40, 'okr.slidesProduced'],
    ['own', 'strategy', 5, 100, 'okr.transformationOffice'],
    ['events', 18, 'okr.events'],
    ['genUpgrades', 65, 'okr.genUpgrades'],
    ['present', null, 5_000, 'okr.presentTimes'],
    ['produce', 'kitchen', 1e45, 'okr.coffeesBefore9'],
    ['produce', 'controlling', 1e42, 'okr.fileReports'],
    ['own', 'kitchen', 5, 250, 'okr.coffeeMachine'],
    ['own', 'meetings', 5, 100, 'okr.boardRetreat'],
    ['bigPresent', 1e30, 'okr.bigPresent'],
    ['earnVis', 1e33, 'okr.earnVis'],
  ],
  // 11 CEO
  [
    ['produce', 'comms', 1e50, 'okr.sendEmails'],
    ['own', 'comms', 5, 500, 'okr.employDirectors'],
    ['produce', 'meetings', 1e40, 'okr.meetingHours'],
    ['openPacks', 5, 'okr.openPacks'],
    ['produce', 'strategy', 1e50, 'okr.slidesProduced'],
    ['own', 'strategy', 5, 500, 'okr.transformationOffice'],
    ['events', 20, 'okr.events'],
    ['genUpgrades', 80, 'okr.genUpgrades'],
    ['present', null, 10_000, 'okr.presentTimes'],
    ['produce', 'kitchen', 1e55, 'okr.coffeesBefore9'],
    ['produce', 'controlling', 1e52, 'okr.fileReports'],
    ['own', 'controlling', 5, 500, 'okr.offshore'],
    ['own', 'kitchen', 5, 500, 'okr.coffeeMachine'],
    ['own', 'meetings', 5, 500, 'okr.boardRetreat'],
    ['bigPresent', 1e38, 'okr.bigPresent'],
    ['earnVis', 1e42, 'okr.earnVis'],
  ],
];

/**
 * Balancing knobs per rank (index = rank): multiply amount targets (produce,
 * earnVis, bigPresent) and unit-count targets (own). Tune with .
 */
export const AMOUNT_SCALE = [4, 1e4, 2e7, 5e10, 1e12, 3e12, 1e12, 1e12, 1e12, 1e12, 1e12, 1e12];
export const COUNT_SCALE = [2, 3, 4, 6, 8, 6, 6, 6, 6, 6, 6, 6];

function scaleGoal(goal: OkrGoal, rank: number): OkrGoal {
  const a = AMOUNT_SCALE[rank] ?? 1;
  const c = COUNT_SCALE[rank] ?? 1;
  switch (goal.type) {
    case 'produce':
    case 'earnVis':
    case 'bigPresent':
      return { ...goal, amount: niceRound(goal.amount * a) };
    case 'own':
      return { ...goal, count: Math.max(1, Math.round(goal.count * c)) };
    default:
      return goal;
  }
}

/** Rounds to 2 significant digits so titles read "Send 25B Emails", not "Send 24.7B". */
function niceRound(n: number): number {
  return n < 100 ? Math.round(n) : Number(n.toPrecision(2));
}

function toGoal(r: Row): { goal: OkrGoal; titleKey: string } {
  switch (r[0]) {
    case 'produce':
      return { goal: { type: 'produce', dept: r[1], amount: r[2] }, titleKey: r[3] };
    case 'own':
      return { goal: { type: 'own', dept: r[1], tier: r[2], count: r[3] }, titleKey: r[4] };
    case 'present':
      return { goal: { type: 'present', dept: r[1] ?? undefined, count: r[2] }, titleKey: r[3] };
    case 'earnVis':
      return { goal: { type: 'earnVis', amount: r[1] }, titleKey: r[2] };
    case 'bigPresent':
      return { goal: { type: 'bigPresent', amount: r[1] }, titleKey: r[2] };
    case 'openPacks':
      return { goal: { type: 'openPacks', count: r[1] }, titleKey: r[2] };
    case 'genUpgrades':
      return { goal: { type: 'genUpgrades', count: r[1] }, titleKey: r[2] };
    case 'events':
      return { goal: { type: 'events', count: r[1] }, titleKey: r[2] };
  }
}

function rewardFor(rank: number, index: number): OkrReward {
  const reward: OkrReward = { insights: 10 + rank * 8 + index * 2 };
  if (index % 3 === 2) reward.packs = 1;
  if (index % 4 === 3) reward.stockOptions = 1 + Math.floor(rank / 3);
  return reward;
}

export const OKRS: OkrConfig[][] = TABLE.map((rows, rank) =>
  rows.map((row, i) => {
    const { goal, titleKey } = toGoal(row);
    return { id: `r${rank}_${i}`, rank, titleKey, goal: scaleGoal(goal, rank), reward: rewardFor(rank, i) };
  }),
);

export const ACTIVE_OKR_SLOTS = 3;

export function okrTarget(goal: OkrGoal): number {
  switch (goal.type) {
    case 'produce':
    case 'earnVis':
    case 'bigPresent':
      return goal.amount;
    default:
      return goal.count;
  }
}
