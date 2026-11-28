/**
 * Every tunable number of the game lives here (plus per-tier numbers in
 * departments.ts and OKR targets in okrs.ts). Run `npm run sim` after changes.
 */
export const BALANCE = {
  /** Fixed simulation step. */
  tickMs: 100,

  /** Base cycle duration per tier (index 0 = tier 1). */
  cycleSec: [1.2, 3, 6, 12, 30],
  /** Below this cycle time the bar is drawn permanently full and shows "/ SEC". */
  fastCycleSec: 0.5,

  /** Cost multiplier from one tier to the next (applied in departments.ts). */
  tierCostGrowth: 30,

  /** Presenting work: VIS = floor(k_dept * stock^exponent * rankMult * buffs). */
  presentExponent: 0.6,
  presentCooldownSec: 3,

  /** rankMultiplier = rankMultBase ^ rankIndex */
  rankMultBase: 2.5,

  /** Executive Assistant: unlocked at this rank index, auto-presents every N s. */
  assistantUnlockRank: 1,
  assistantBaseIntervalSec: 10,
  assistantIntervalPerRank: 0.85,
  assistantMinIntervalSec: 3,
  /** The assistant keeps enough stock to hire this many units that cost the resource. */
  assistantReserveUnits: 5,

  /** Starting kit after every reset (promotion or job-hop). */
  startVis: 20,
  startOwned: { kitchen: 1, comms: 1 } as Record<string, number>,

  /** Insights-based generator upgrades: cost = ceil(base * growth^level), +X% per level. */
  genUpgradeCostBase: 3,
  genUpgradeCostGrowth: 1.08,
  genUpgradePctPerLevel: 10,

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
  offlineChunkMax: 400,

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

  /** Coworker packs. */
  packSize: 3,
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
