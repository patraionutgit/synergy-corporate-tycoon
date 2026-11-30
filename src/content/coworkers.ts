import type { DeptId } from './departments';

export const RARITIES = ['free', 'full', 'key', 'nephew'] as const;
export type Rarity = (typeof RARITIES)[number];
export type BuffType = 'speed' | 'power' | 'discount' | 'luck';
export type Target = DeptId | 'all';

/**
 * A card effect. `pct` is a percentage change. Positive effects scale with the
 * card level; negative ones (debuffs) stay fixed.
 */
export type CardEffect =
  | { stat: 'prod'; target: Target; pct: number } // output of all tiers
  | { stat: 'speed'; target: Target; pct: number } // cycle speed (+100% = cycles twice as fast)
  | { stat: 'vis'; target: Target; pct: number } // Visibility from presenting
  | { stat: 'cost'; target: Target; pct: number } // negative = discount
  | { stat: 'offline'; pct: number } // offline earnings
  | { stat: 'offlineCap'; hours: number } // extra hours of offline cap (scales)
  | { stat: 'morale'; pct: number } // morale drain rate (negative = slower)
  | { stat: 'eventReward'; pct: number } // luck: bigger rewards from office events
  | { stat: 'autoCancelMeetings' }
  | { stat: 'cannotBench' }
  /** Python Intern: the department works overtime (×speedMult) for a while, then the card leaves for a competitor. */
  | { stat: 'automate'; dept: DeptId; minutes: number; cooldownHours: number; speedMult: number };

export interface Portrait {
  hair: 'short' | 'long' | 'bald' | 'bun' | 'spiky' | 'curly' | 'none';
  hairColor: string;
  skin: string;
  suit: string;
  tie: string;
  glasses: boolean;
  mouth: 'smile' | 'flat' | 'smirk' | 'tired';
  /** Optional extras, drawn by <Portrait>. */
  extra?: 'headset' | 'sunglasses' | 'antenna' | 'dogears';
  /** Player avatar details that change with the rank. */
  noTie?: boolean;
  badge?: boolean;
  pocket?: boolean;
  crown?: boolean;
}

export interface CoworkerConfig {
  id: string;
  rarity: Rarity;
  dept: DeptId;
  buff: BuffType;
  effects: CardEffect[];
  portrait: Portrait;
}

export const COWORKERS: CoworkerConfig[] = [
  // ── Freelancers (grey) ──────────────────────────────────────────────
  {
    id: 'vacation', rarity: 'free', dept: 'kitchen', buff: 'luck',
    effects: [{ stat: 'offline', pct: 40 }, { stat: 'offlineCap', hours: 1 }],
    portrait: { hair: 'long', hairColor: '#F0D36B', skin: '#C98B63', suit: '#4AA8F0', tie: '#F6C343', glasses: true, mouth: 'tired', extra: 'sunglasses' },
  },
  {
    id: 'randy', rarity: 'free', dept: 'comms', buff: 'power',
    effects: [{ stat: 'prod', target: 'comms', pct: 60 }, { stat: 'vis', target: 'comms', pct: -10 }],
    portrait: { hair: 'short', hairColor: '#A0522D', skin: '#F2C9A0', suit: '#9AA3B2', tie: '#E0402E', glasses: false, mouth: 'flat' },
  },
  {
    id: 'buzzword', rarity: 'free', dept: 'strategy', buff: 'speed',
    effects: [{ stat: 'speed', target: 'strategy', pct: 30 }],
    portrait: { hair: 'none', hairColor: '#4A4F5A', skin: '#B8C4D6', suit: '#6B7280', tie: '#4AA8F0', glasses: false, mouth: 'smile', extra: 'antenna' },
  },
  {
    id: 'intern_month', rarity: 'free', dept: 'kitchen', buff: 'power',
    effects: [{ stat: 'prod', target: 'kitchen', pct: 50 }],
    portrait: { hair: 'curly', hairColor: '#2A2E35', skin: '#8D5A3B', suit: '#7BD650', tie: '#2A2E35', glasses: false, mouth: 'smile' },
  },
  {
    id: 'plant', rarity: 'free', dept: 'kitchen', buff: 'luck',
    effects: [{ stat: 'morale', pct: -30 }],
    portrait: { hair: 'bun', hairColor: '#7A4A2A', skin: '#F5D2B8', suit: '#2E7D4F', tie: '#7BD650', glasses: true, mouth: 'smile' },
  },
  {
    id: 'printer', rarity: 'free', dept: 'controlling', buff: 'speed',
    effects: [{ stat: 'speed', target: 'controlling', pct: 25 }],
    portrait: { hair: 'bald', hairColor: '#5A3A22', skin: '#E2B391', suit: '#555B66', tie: '#F6C343', glasses: false, mouth: 'flat' },
  },
  {
    id: 'tetris', rarity: 'free', dept: 'meetings', buff: 'speed',
    effects: [{ stat: 'speed', target: 'meetings', pct: 30 }],
    portrait: { hair: 'short', hairColor: '#D9772B', skin: '#F2C9A0', suit: '#3557A0', tie: '#E58FA6', glasses: true, mouth: 'smirk' },
  },
  {
    id: 'lurker', rarity: 'free', dept: 'comms', buff: 'discount',
    effects: [{ stat: 'cost', target: 'comms', pct: -15 }],
    portrait: { hair: 'long', hairColor: '#3B2A1E', skin: '#E8B48C', suit: '#2A2E35', tie: '#555B66', glasses: false, mouth: 'flat', extra: 'headset' },
  },
  // ── Full-Timers (blue) ──────────────────────────────────────────────
  {
    id: 'consultant', rarity: 'full', dept: 'strategy', buff: 'power',
    effects: [{ stat: 'prod', target: 'strategy', pct: 200 }, { stat: 'prod', target: 'kitchen', pct: -20 }],
    portrait: { hair: 'spiky', hairColor: '#E8C15A', skin: '#E8B48C', suit: '#2A2E35', tie: '#4AA8F0', glasses: false, mouth: 'smile' },
  },
  {
    id: 'offline', rarity: 'full', dept: 'meetings', buff: 'speed',
    effects: [{ stat: 'autoCancelMeetings' }, { stat: 'speed', target: 'meetings', pct: 20 }],
    portrait: { hair: 'bald', hairColor: '#8A8F99', skin: '#E2B391', suit: '#555B66', tie: '#7A4FD6', glasses: true, mouth: 'flat' },
  },
  {
    id: 'party', rarity: 'full', dept: 'kitchen', buff: 'discount',
    effects: [{ stat: 'cost', target: 'kitchen', pct: -25 }, { stat: 'morale', pct: -50 }],
    portrait: { hair: 'long', hairColor: '#5A3A22', skin: '#F5D2B8', suit: '#E58FA6', tie: '#FFFFFF', glasses: false, mouth: 'smile' },
  },
  {
    id: 'loyalist', rarity: 'full', dept: 'comms', buff: 'luck',
    effects: [{ stat: 'prod', target: 'all', pct: 10 }, { stat: 'eventReward', pct: 25 }],
    portrait: { hair: 'curly', hairColor: '#9AA3B2', skin: '#C98B63', suit: '#8A5530', tie: '#2E7D4F', glasses: true, mouth: 'tired' },
  },
  {
    id: 'sherpa', rarity: 'full', dept: 'controlling', buff: 'discount',
    effects: [{ stat: 'cost', target: 'controlling', pct: -20 }],
    portrait: { hair: 'short', hairColor: '#2A2E35', skin: '#8D5A3B', suit: '#2E7D4F', tie: '#F6C343', glasses: true, mouth: 'smile' },
  },
  {
    id: 'dj', rarity: 'full', dept: 'kitchen', buff: 'speed',
    effects: [{ stat: 'speed', target: 'kitchen', pct: 40 }],
    portrait: { hair: 'spiky', hairColor: '#7A4FD6', skin: '#F2C9A0', suit: '#1B2A47', tie: '#E58FA6', glasses: false, mouth: 'smirk', extra: 'headset' },
  },
  {
    id: 'inboxzero', rarity: 'full', dept: 'comms', buff: 'speed',
    effects: [{ stat: 'speed', target: 'comms', pct: 50 }, { stat: 'prod', target: 'comms', pct: -10 }],
    portrait: { hair: 'bun', hairColor: '#D9772B', skin: '#F2C9A0', suit: '#FFFFFF', tie: '#4AA8F0', glasses: false, mouth: 'smile' },
  },
  {
    id: 'synergizer', rarity: 'full', dept: 'strategy', buff: 'power',
    effects: [{ stat: 'vis', target: 'all', pct: 25 }],
    portrait: { hair: 'short', hairColor: '#E8C15A', skin: '#F5D2B8', suit: '#3557A0', tie: '#F6C343', glasses: false, mouth: 'smile' },
  },
  // ── Key Talent (purple) ─────────────────────────────────────────────
  {
    id: 'excel', rarity: 'key', dept: 'controlling', buff: 'power',
    effects: [{ stat: 'prod', target: 'controlling', pct: 150 }],
    portrait: { hair: 'short', hairColor: '#3B2A1E', skin: '#F2C9A0', suit: '#2E7D4F', tie: '#F6C343', glasses: true, mouth: 'smirk' },
  },
  {
    id: 'agile', rarity: 'key', dept: 'meetings', buff: 'speed',
    effects: [{ stat: 'vis', target: 'meetings', pct: 100 }, { stat: 'speed', target: 'meetings', pct: -50 }],
    portrait: { hair: 'curly', hairColor: '#D9772B', skin: '#F5D2B8', suit: '#E0402E', tie: '#2A2E35', glasses: false, mouth: 'smile' },
  },
  {
    id: 'python', rarity: 'key', dept: 'controlling', buff: 'speed',
    effects: [{ stat: 'automate', dept: 'controlling', minutes: 15, cooldownHours: 6, speedMult: 3 }, { stat: 'speed', target: 'controlling', pct: 20 }],
    portrait: { hair: 'bun', hairColor: '#2A2E35', skin: '#8D5A3B', suit: '#3557A0', tie: '#7BD650', glasses: true, mouth: 'smile' },
  },
  {
    id: 'micromanager', rarity: 'key', dept: 'meetings', buff: 'discount',
    effects: [{ stat: 'cost', target: 'all', pct: -20 }, { stat: 'morale', pct: 100 }],
    portrait: { hair: 'bald', hairColor: '#CCCCCC', skin: '#E8B48C', suit: '#1B2A47', tie: '#D94C3D', glasses: true, mouth: 'flat' },
  },
  {
    id: 'influencer', rarity: 'key', dept: 'comms', buff: 'power',
    effects: [{ stat: 'vis', target: 'all', pct: 50 }, { stat: 'prod', target: 'comms', pct: -20 }],
    portrait: { hair: 'long', hairColor: '#E8C15A', skin: '#C98B63', suit: '#FFFFFF', tie: '#E58FA6', glasses: false, mouth: 'smirk', extra: 'sunglasses' },
  },
  {
    id: 'architect', rarity: 'key', dept: 'strategy', buff: 'speed',
    effects: [{ stat: 'speed', target: 'strategy', pct: 60 }],
    portrait: { hair: 'spiky', hairColor: '#3B2A1E', skin: '#E2B391', suit: '#2A2E35', tie: '#7A4FD6', glasses: true, mouth: 'flat' },
  },
  // ── The Boss's Nephew (orange) ──────────────────────────────────────
  {
    id: 'nephew', rarity: 'nephew', dept: 'comms', buff: 'luck',
    effects: [{ stat: 'vis', target: 'all', pct: 300 }, { stat: 'cannotBench' }],
    portrait: { hair: 'spiky', hairColor: '#2A2E35', skin: '#F2C9A0', suit: '#D94C3D', tie: '#F6C343', glasses: false, mouth: 'smirk' },
  },
  {
    id: 'dog', rarity: 'nephew', dept: 'kitchen', buff: 'luck',
    effects: [{ stat: 'morale', pct: -100 }, { stat: 'offline', pct: 60 }, { stat: 'prod', target: 'all', pct: 25 }],
    portrait: { hair: 'none', hairColor: '#C98B4E', skin: '#E0B07A', suit: '#E0402E', tie: '#F6C343', glasses: false, mouth: 'smile', extra: 'dogears' },
  },
];

export const COWORKER_BY_ID: Record<string, CoworkerConfig> = Object.fromEntries(COWORKERS.map((c) => [c.id, c]));
