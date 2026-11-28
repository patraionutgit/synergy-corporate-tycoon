import type { Decimal } from './decimal';
import type { DeptId } from '../content/departments';
import type { RngState } from './rng';
import type { BuffSpec, OfficeEventConfig } from '../content/events';
import type { Notation } from './format';

export interface GenState {
  owned: Decimal;
  /** Cycle progress in [0, 1). */
  progress: number;
}

export interface DeptState {
  resource: Decimal;
  gens: GenState[];
  /** Seconds until the department can present again. */
  presentCooldown: number;
  /** Seconds until the Executive Assistant presents this department. */
  assistantTimer: number;
}

export interface ActiveBuff extends BuffSpec {
  source: string;
  /** Simulated time (ms) when it ends. */
  until: number;
}

export interface CardState {
  level: number;
  /** Dupes collected towards the next level. */
  dupes: number;
  benched: boolean;
  /** Python Intern style automation: active until / away until (sim ms). */
  activeUntil?: number;
  awayUntil?: number;
}

export interface RankStats {
  produced: Record<DeptId, Decimal>;
  presents: Record<DeptId, number>;
  visEarned: Decimal;
  bestPresent: Decimal;
  packsOpened: number;
  genUpgrades: number;
  events: number;
}

export interface LifetimeStats {
  visEarned: Decimal;
  /** VIS earned since the last job-hop (feeds Endorsements). */
  careerVis: Decimal;
  highestRank: number;
  promotions: number;
  jobHops: number;
  presents: number;
  rankStartTime: number;
}

export interface PendingEvent {
  id: OfficeEventConfig['id'];
  /** Sim ms when the toast expires. */
  expires: number;
}

export interface Settings {
  sound: boolean;
  haptics: boolean;
  notation: Notation;
  reducedMotion: boolean;
  assistant: boolean;
}

export interface GameState {
  version: number;
  /** Simulated milliseconds since the save was created. */
  time: number;
  /** Wall clock (epoch ms) of the last tick/save, for offline progress. */
  lastWall: number;
  rng: RngState;

  vis: Decimal;
  insights: number;
  stockOptions: number;
  endorsements: number;
  packs: number;

  rank: number;
  okrDone: string[];
  okrClaimed: string[];
  /** Set when every OKR of the rank is claimed. */
  reviewReady: boolean;

  depts: Record<DeptId, DeptState>;
  /** Insights upgrade level per department/tier (kept across promotions). */
  genLevels: Record<DeptId, number[]>;
  cards: Record<string, CardState>;

  morale: number;
  buffs: ActiveBuff[];
  boostUntil: number;
  nextEventAt: number;
  event: PendingEvent | null;

  stats: RankStats;
  life: LifetimeStats;
  settings: Settings;
  tutorialStep: number;
  /** Wall clock (epoch ms) when the free daily shop gift was last claimed. */
  shopGiftAt: number;
  /** Wall clock (epoch ms) when this save was created (live event stub timer). */
  createdWall: number;
  /** Achievement-ish flags (e.g. "seenStrategyLock"). */
  flags: Record<string, boolean>;
}

/** Notifications the engine emits for the UI (floating numbers, toasts...). */
export type GameEvent =
  | { type: 'present'; dept: DeptId; vis: Decimal; auto: boolean }
  | { type: 'okrDone'; id: string }
  | { type: 'reviewReady' }
  | { type: 'eventStart'; id: PendingEvent['id'] }
  | { type: 'eventEnd'; id: PendingEvent['id'] }
  | { type: 'automationEnded'; card: string };
