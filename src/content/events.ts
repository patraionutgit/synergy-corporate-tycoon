import type { DeptId } from './departments';

/** A timed modifier applied by events or boosts. */
export interface BuffSpec {
  prodMult?: number;
  visMult?: number;
  /** Restrict prodMult to one department (visMult is always global). */
  dept?: DeptId;
  durationSec: number;
}

export interface EventChoice {
  id: string;
  /** Timed buff applied when chosen. */
  buff?: BuffSpec;
  /** Lump sum of VIS = seconds of current VIS income (estimated from last presentations). */
  visSeconds?: number;
  insights?: number;
}

export interface OfficeEventConfig {
  id: 'uselessMeeting' | 'replyAllStorm' | 'fridayDeadline';
  weight: number;
  /** Rank index from which the event can appear. */
  minRank: number;
  /** Applied immediately when the event appears (e.g. Reply-All Storm). */
  onStart?: BuffSpec;
  /** Choices; the first one is used when the toast times out (if `defaultChoice`). */
  choices: EventChoice[];
  /** Choice id taken automatically when the toast expires. */
  timeoutChoice?: string;
}

export const OFFICE_EVENTS: OfficeEventConfig[] = [
  {
    id: 'uselessMeeting',
    weight: 4,
    minRank: 0,
    choices: [
      { id: 'cancel', buff: { prodMult: 1.1, durationSec: 60 } },
      { id: 'attend', visSeconds: 90, insights: 2 },
    ],
  },
  {
    id: 'replyAllStorm',
    weight: 3,
    minRank: 0,
    onStart: { prodMult: 3, dept: 'comms', visMult: 0.5, durationSec: 30 },
    choices: [{ id: 'mute' }, { id: 'ignore' }],
    timeoutChoice: 'ignore',
  },
  {
    id: 'fridayDeadline',
    weight: 2,
    minRank: 1,
    choices: [{ id: 'sprint', buff: { prodMult: 2, visMult: 2, durationSec: 120 }, insights: 3 }],
    timeoutChoice: 'sprint',
  },
];
