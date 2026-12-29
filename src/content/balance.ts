/**
 * Every tunable number of the game lives here (plus per-tier numbers in
 * departments.ts and OKR targets in okrs.ts). Run `npm run sim` after changes.
 */
export const BALANCE = {
  /** Fixed simulation step. */
  tickMs: 100,

  /** Base cycle duration per tier (index 0 = tier 1). */
  cycleSec: [1.2, 3, 6, 12, 24, 48, 90, 180, 360, 720, 1440, 2880, 3600, 4500, 5400, 7200, 9000, 10800, 14400, 18000, 21600, 28800],
  /** At or below this cycle time (automated jobs) the bar is drawn permanently full and shows "/ SEC". */
  fastCycleSec: 1,
  /** Roles at the 1 s cycle pay in this many parts per second, so the numbers move smoothly. */
  fastPayoutsPerSec: 4,

  /**
   * Growth of the lower-tier part of the price per unit bought (index = tier; the 1 VIS never grows).
   * Flat lower-tier prices make the chain grow exponentially (the sim overflowed in ~3 h).
   * Units made by the tier above are free and do not raise the price.
   */
  costGrowth: [1, 1.02, 1.02, 1.025, 1.03, 1.03, 1.035, 1.035, 1.04, 1.04, 1.045, 1.05, 1.05, 1.05, 1.055, 1.055, 1.06, 1.06, 1.065, 1.065, 1.07, 1.07],
  /** A unit never costs more than this many units of the role below, however many you bought. */
  prevCostCap: 1000,
  /** VIS every unit costs, whatever the tier (higher tiers also cost units of the tier below). */
  /** VIS per step of hireVisCost: Intern 1, Coordinator 2...; each department starts one higher. */
  hireVis: 1,
  /** Work stock (Coffee, Emails...) a unit costs: base × growth^tier (Intern 2, Coordinator 100, Program 5,000...). */
  hireResBase: 2,
  hireResGrowth: 50,
  /** Base units of the tier below that one unit of tier k costs (index = tier). Tier 2+ costs no VIS. */
  prevTierCost: [0, 10, 15, 20, 25, 30, 40, 50, 60, 75, 90, 100, 100, 100, 120, 120, 150, 150, 200, 200, 250, 250],
  /**
   * Work of the department you must have saved to unlock a tier for the year
   * (index = tier; tier 1 is always open). Unlocking spends it.
   */
  tierUnlockCost: [0, 500, 5e4, 5e6, 5e8, 5e10, 5e12, 5e14, 5e16, 5e18, 5e20, 5e22, 5e24, 5e26, 5e28, 5e30, 5e32, 5e34, 5e36, 5e38, 5e40, 5e42],
  /** Year in the corporation from which a tier can be unlocked at all (index = tier). */
  tierUnlockYear: [1, 1, 1, 1, 2, 4, 6, 9, 12, 16, 20, 25, 30, 35, 40, 46, 52, 58, 65, 72, 80, 90],
  /** Tier k (k ≥ 2) output: units of tier k-1 per unit per cycle (index = tier; tier 1 is per department). */
  tierOutput: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],

  /**
   * Insights for every new power of ten a role reaches (10, 100, 1000...):
   * (department index + 1) × (tier + 1). Interns 1, Coordinators 2, Programs 3...;
   * Juniors 2, Seniors 4...; Analysts 3, Senior Analysts 6...
   */
  levelInsightsPerDept: 1,
  /** Tapping a generator skips this many seconds of its current cycle. */
  tapSkipSec: 1,

  /** yearMultiplier = yearMultBase ^ (years − 1) (multiplies all VIS income). */
  yearMultBase: 1.15,
  /** First year of each rank title: Intern ... CEO over years 1–100, then Reptilian Intern ... Reptilian CEO over 101–200. */
  rankStartYear: [1, 3, 6, 10, 15, 21, 28, 36, 45, 56, 70, 85, 101, 103, 106, 110, 115, 121, 128, 136, 145, 156, 170, 185],
  /** The game is designed up to this year. */
  maxYear: 200,

  /** Starting kit after every reset (promotion or job-hop). */
  startVis: 20,
  /** Every department starts with its first role hired, so a newly opened one works right away. */
  startOwned: { kitchen: 1, comms: 1, controlling: 1, strategy: 1, meetings: 1 } as Record<string, number>,
  /** Each time a role's owned bar fills (a new power of ten), that role produces this much more. */
  levelBoost: 1.1,
  /** Tap combo: every tap on the same role adds this, up to comboMax; a pause longer than comboWindowMs ends it. */
  comboStep: 0.2,
  comboMax: 3,
  comboWindowMs: 1000,
  /** TAP x10 (rewarded ad): multiplies every tap combo for this long. */
  tapBoostMult: 10,
  tapBoostSec: 180,

  /** Personal Brand: level L costs brandCostBase × brandCostGrowth^L VIS and adds brandBonusPerLevel production. */
  brandCostBase: 500,
  brandCostGrowth: 2.5,
  brandBonusPerLevel: 0.05,
  /** Campaigns: cost campaignIncomeSec seconds of VIS income (at least campaignMinCost), x campaignMult production in one department for campaignSec. */
  campaignIncomeSec: 1800,
  campaignMinCost: 100,
  campaignMult: 2,
  campaignSec: 900,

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
  offlineMinSec: 300,

  /** Coffee Break boost (rewarded ad). */
  boostMult: 2,
  boostDurationSec: 4 * 3600,
  /** Most Coffee Break time you can stack with ads, so players come back regularly. */
  boostMaxSec: 12 * 3600,
  /** Another ad can be watched once less than this is left; it tops up to boostMaxSec. */
  boostAdBelowSec: 10 * 3600,

  /** Bonus emails: one every 30–60 s in the office, crossing the screen in 10 s. */
  mailMinGapSec: 30,
  mailMaxGapSec: 60,
  mailFlySec: 10,
  /** Chance (%) of each bonus. */
  mailWeights: { passive: 47.5, stack: 47.5, stock: 5 },
  /** x2 production and Visibility for this long (without / with an ad). */
  mailPassiveSec: 30,
  mailPassiveAdSec: 120,
  /** More units of every role, in % (without / with an ad). */
  mailStackPct: 10,
  mailStackAdPct: 25,
  /** Stock Options: base, +1 per 10 years; an ad doubles them. */
  mailStockBase: 10,

  /** Free daily shop gift. */
  shopGiftHours: 24,
  shopGiftPacks: 1,
  shopGiftStockOptions: 5,

  /** OKR letters: cards inside every letter, plus a full pack for OKRs that reward one. */
  letterCards: 3,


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
