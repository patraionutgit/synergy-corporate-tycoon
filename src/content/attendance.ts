/**
 * Perfect attendance: a reward for every day in a row you open the game.
 * The week repeats; missing a day starts again at day 1.
 * Insights grow with years in the corporation like folders do.
 */
export type AttendanceReward =
  | { type: 'insights'; amount: number }
  | { type: 'stockOptions'; amount: number }
  | { type: 'folder'; kind: 'normal' | 'gold' };

export const ATTENDANCE_WEEK: AttendanceReward[] = [
  { type: 'insights', amount: 100 },
  { type: 'folder', kind: 'normal' },
  { type: 'stockOptions', amount: 10 },
  { type: 'insights', amount: 250 },
  { type: 'folder', kind: 'normal' },
  { type: 'stockOptions', amount: 20 },
  { type: 'folder', kind: 'gold' },
];

/** Local hour of the daily reminder notification. */
export const ATTENDANCE_REMINDER_HOUR = 9;
