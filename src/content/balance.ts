/**
 * Every tunable number of the game lives here (plus per-tier numbers in
 * departments.ts and OKR targets in okrs.ts). Run `npm run sim` after changes.
 */
export const BALANCE = {
  /** Fixed simulation step. */
  tickMs: 100,

  /** Base cycle duration per tier (index 0 = tier 1). */
  cycleSec: [1.2, 3, 6, 12, 30],
  /** At or below this cycle time (automated jobs) the bar is drawn permanently full and shows "/ SEC". */
  fastCycleSec: 1,

  /**
   * Growth of the lower-tier part of the price per unit bought (index = tier; the 1 VIS never grows).
   * Flat lower-tier prices make the chain grow exponentially (the sim overflowed in ~3 h).
   * Units made by the tier above are free and do not raise the price.
   */
  costGrowth: [1, 1.02, 1.02, 1.025, 1.03],
  /** VIS every unit costs, whatever the tier (higher tiers also cost units of the tier below). */
  hireVis: 1,
  /** Base units of the tier below that one unit of tier k costs (index = tier). Tier 2+ costs no VIS. */
  prevTierCost: [0, 10, 15, 20, 30],
  /**
   * Work of the department you must have saved to unlock a tier for the year
   * (index = tier; tier 1 is always open). Unlocking spends it.
   */
  tierUnlockCost: [0, 500, 50_000, 5_000_000, 500_000_000],
  /** Tier k (k ≥ 2) output: units of tier k-1 per unit per cycle (index = tier; tier 1 is per department). */
  tierOutput: [0, 1, 1, 0.5, 0.5],

  /**
   * Insights for every new power of ten a role reaches (10, 100, 1000...):
   * (department index + 1) × (tier + 1). Interns 1, Coordinators 2, Programs 3...;
   * Juniors 2, Seniors 4...; Analysts 3, Senior Analysts 6...
   */
  levelInsightsPerDept: 1,
  /** Tapping a generator skips this many seconds of its current cycle. */
  tapSkipSec: 1,

  /** rankMultiplier = rankMultBase ^ rankIndex (multiplies all VIS income). */
  rankMultBase: 2.5,

  /** Starting kit after every reset (promotion or job-hop). */
  startVis: 20,
  startOwned: { kitchen: 1, comms: 1 } as Record<string, number>,

  /** VIS per second you always get (before Vision upgrades and the rank multiplier). */
  visBasePerSec: 1,

  /** Endorsements (job-hopping). */
  jobHopMinRank: 5,
  endorsementPct: 5,
  endorsementsPerRankAbove: 3,
  endorsementsPerVisDecade: 2,
  endorsementsVisFloorExp: 10,

  /** Morale. */
  moraleDrainPerMin: 1,
  moraleLowThreshold: 50,
  moraleLowPenalty: 0.9,

  /** Offline / vacation. */
  offlineCapHours: 8,
  offlineMinSec: 60,

  /** Coffee Break boost (rewarded ad later). */
  boostMult: 2,
  boostDurationSec: 4 * 3600,

  /** Random events: one every 3–5 minutes of active play. */
  eventMinGapSec: 180,
  eventMaxGapSec: 300,
  eventToastSec: 20,

  /** Free daily shop gift. */
  shopGiftHours: 24,
  shopGiftPacks: 1,
  shopGiftStockOptions: 5,
  /** Live event stub: starts this many days after the first launch of a save. */
  liveEventStartDays: 5,

  /** OKR letters: cards inside every letter, plus a full pack for OKRs that reward one. */
  letterCards: 3,

  /** Hidden debug cheat (debug builds only): hold the profile picture. */
  debugHoldMs: 600,
  debugVisStart: 1_000_000,
  debugVisRampSec: 10,
  debugVisMaxPerSec: 10_000_000,

  /** Coworker packs. */
  packSize: 5,
  dropRates: { free: 70, full: 22, key: 7, nephew: 1 },
  packStockOptionCost: 10,
  headhuntInsightCost: { free: 40, full: 120, key: 350, nephew: 1200 },
  /** Dupes needed for the next level = base[rarity] * 2^(level-1). */
  cardNeedBase: { free: 5, full: 3, key: 2, nephew: 1 },
  /** Insights needed to apply a level-up = base * level. */
  cardUpgradeInsightBase: { free: 5, full: 10, key: 20, nephew: 50 },
  /** Positive card effects scale with level: value * (1 + levelScale * (level - 1)). */
  cardLevelScale: 0.25,
} as const;

export type Balance = typeof BALANCE;
