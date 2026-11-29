import { ATTENDANCE_WEEK, type AttendanceReward } from '../content/attendance';
import { FOLDER_CVS, folderInsightScale } from '../content/folders';
import { folderInsights } from './advisors';
import { drawCvs, drawGoldCvs, type CvDraw } from './cvs';
import type { GameState } from './types';

/** Local calendar day as a number (days since 1970 in the phone's time zone). */
export function localDay(wallMs: number): number {
  const d = new Date(wallMs);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

export interface AttendanceStatus {
  /** Day of the week cycle shown as today (1-7). */
  day: number;
  /** Streak length, counting today. */
  streak: number;
  canClaim: boolean;
}

export function attendanceStatus(state: GameState, now: number): AttendanceStatus {
  const a = state.attendance;
  const today = localDay(now);
  if (a.lastDay === today) return { day: ((a.streak - 1) % 7) + 1, streak: a.streak, canClaim: false };
  const streak = a.lastDay === today - 1 ? a.streak + 1 : 1;
  return { day: ((streak - 1) % 7) + 1, streak, canClaim: true };
}

export function attendanceReward(day: number): AttendanceReward {
  return ATTENDANCE_WEEK[(day - 1) % ATTENDANCE_WEEK.length];
}

export interface AttendanceClaim {
  day: number;
  folder: 'normal' | 'gold';
  insights: number;
  stockOptions: number;
  cvs: CvDraw[];
}

/** Claims today's attendance reward (null if already claimed today). */
export function claimAttendance(state: GameState, now: number): AttendanceClaim | null {
  const st = attendanceStatus(state, now);
  if (!st.canClaim) return null;
  state.attendance = { streak: st.streak, lastDay: localDay(now) };
  const r = attendanceReward(st.day);
  const claim: AttendanceClaim = { day: st.day, folder: 'normal', insights: 0, stockOptions: 0, cvs: [] };
  if (r.type === 'insights') claim.insights = Math.round(r.amount * folderInsightScale(state.years));
  if (r.type === 'stockOptions') claim.stockOptions = r.amount;
  if (r.type === 'folder') {
    claim.folder = r.kind;
    claim.insights = folderInsights(state, r.kind);
    claim.cvs = r.kind === 'gold' ? drawGoldCvs(state, FOLDER_CVS.gold) : drawCvs(state, FOLDER_CVS.normal);
  }
  state.insights += claim.insights;
  state.stats.insightsEarned = (state.stats.insightsEarned ?? 0) + claim.insights;
  if (r.type === 'folder') state.stats.foldersOpened = (state.stats.foldersOpened ?? 0) + 1;
  state.stockOptions += claim.stockOptions;
  return claim;
}
