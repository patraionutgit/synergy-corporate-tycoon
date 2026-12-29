import type { Decimal } from './decimal';
import type { DeptId } from '../content/departments';
import type { RngState } from './rng';
import type { Notation } from './format';

export interface GenState {
  owned: Decimal;
  /** Cycle progress in [0, 1). */
  progress: number;
  /** Manual generators (no CV yet): a cycle started by a tap is in progress. */
  running?: boolean;
  /** Units bought with VIS this rank (drives the price; chain-made units do not count). */
  bought?: number;
  /** Highest power of ten of `owned` reached this year: the owned bar keeps that scale (1000–10,000...). */
  peakExp?: number;
  /** Insights earned by reaching new powers of ten, waiting to be collected with a tap. */
  pendingInsights?: number;
  /** Times the owned bar filled up this year: each one makes this role produce ×1.1 (payouts rounded up). */
  boosts?: number;
  /** Tap combo on this role (x1.2 ... x5) and the sim time of the last tap. */
  combo?: number;
  comboAt?: number;
}

export interface DeptState {
  /** Work stock (coffee, emails...) made by tier 1, spent on Vision upgrades. */
  resource: Decimal;
  /** Vision level of this category: each level adds VIS per second (1, then doubles). */
  vision: number;
  /** How many tiers are unlocked this year (tier 1 always; the rest are bought with saved work). */
  tiersOpen: number;
  gens: GenState[];
}

export interface CvState {
  /** Starts at 1; each level doubles output (see content/cvs.ts). */
  level: number;
  /** Cards collected towards the next level. */
  cards: number;
}

/** A timed modifier (email bonus, Personal Brand campaign). */
export interface BuffSpec {
  prodMult?: number;
  visMult?: number;
  /** Restrict prodMult to one department (visMult is always global). */
  dept?: DeptId;
  durationSec: number;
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
  /** Work units (coffee, emails...) produced by tier 1 this rank. */
  produced: Record<DeptId, Decimal>;
  /** Generator taps (each skips 1 s of a cycle) this rank. */
  taps: Record<DeptId, number>;
  visEarned: Decimal;
  /** Highest total VIS per second reached this rank. */
  bestVisRate: Decimal;
  packsOpened: number;
  /** CV upgrades this rank (the field name predates CVs). */
  genUpgrades: number;
  /** Insights collected this year (role levels, folders, attendance). */
  insightsEarned: number;
  /** Time with the game open this year, in ms. */
  activeMs: number;
  /** Folders opened this year (KPI, shop and attendance folders). */
  foldersOpened: number;
}

export interface LifetimeStats {
  visEarned: Decimal;
  /** VIS earned since the last job-hop (feeds Endorsements). */
  careerVis: Decimal;
  highestRank: number;
  promotions: number;
  jobHops: number;
  taps: number;
  rankStartTime: number;
}

export interface Settings {
  sound: boolean;
  haptics: boolean;
  notation: Notation;
  reducedMotion: boolean;
  notifications: boolean;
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
  /** Years in the corporation: 1 at the start, +1 for every reset (promotion or job-hop). Gates CV drops. */
  years: number;
  okrDone: string[];
  okrClaimed: string[];
  /** Folder (normal / gold) of each met KPI this year. */
  folders: Record<string, 'normal' | 'gold'>;
  /** Set when every OKR of the rank is claimed. */
  reviewReady: boolean;
  /** Quest KPIs (upgrades, Insights, folders) count from when they appear: the stat value at that moment. */
  okrBase: Record<string, number>;
  /** okrDone.length when each quest appeared: folders of KPIs met before that don't count. */
  okrBaseDone: Record<string, number>;
  /** KPIs still open when the review became ready: they can be finished before promoting, no new ones come. */
  reviewSlots: string[];

  depts: Record<DeptId, DeptState>;
  /** Advisor cards (bought with Stock Options), kept forever. */
  advisors: Partial<Record<'vision' | 'production' | 'luck', { level: number; cards: number; bought?: number }>>;
  /** Free shop folders: ready count, wall time the next one started counting, total opened (gold/red rhythm). */
  shop: { ready: number; since: number; opened: number };
  /** Perfect attendance: days in a row the game was opened, and the local day last claimed. */
  attendance: { streak: number; lastDay: number };
  /** Personal Brand level (bought with VIS; never resets). */
  brand: number;
  /** Highest role ever unlocked per department (0-based), kept across years and job-hops. */
  discovered: Record<DeptId, number>;
  /** CV collection (kept across promotions and job-hops). */
  cvs: Record<string, CvState>;
  /** Coworker cards (bonuses parked for a future feature; not obtainable right now). */
  cards: Record<string, CardState>;

  morale: number;
  buffs: ActiveBuff[];
  boostUntil: number;
  /** Wall time (ms) until which the "pointless purchase" warning stays quiet. */
  buyWarnUntil: number;
  /** TAP x10 (rewarded ad): sim time when it ends. */
  tapBoostUntil: number;
  /** Sim time the next bonus email is due, and until when the current one is flying (0 = none). */
  mailAt: number;
  mailUntil: number;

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
  /** Tier 1 finished a cycle and added work to the stock (UI shows a floating number). */
  | { type: 'payout'; dept: DeptId; tier?: number; units: Decimal; lucky?: boolean; mult?: number }
  | { type: 'okrDone'; id: string }
  /** A role reached a new power of ten (`count` = exponent) and paid Insights. */
  | { type: 'levelUp'; dept: DeptId; tier: number; count: number; insights: number }
  | { type: 'reviewReady' }
  | { type: 'automationEnded'; card: string };
