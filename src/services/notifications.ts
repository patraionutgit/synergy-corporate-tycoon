import { LocalNotifications } from '@capacitor/local-notifications';
import { BALANCE } from '../content/balance';
import { ATTENDANCE_REMINDER_HOUR } from '../content/attendance';
import { t } from '../content/strings/i18n';
import { attendanceStatus } from '../engine/attendance';
import { shopFolderStatus } from '../engine/advisors';
import type { GameState } from '../engine/types';
import { isNative } from './platform';

/**
 * Local reminders, scheduled when the app goes to the background and cleared
 * when it comes back: a free shop folder is ready, the next Coffee Break ad
 * can be watched, and the daily attendance reward.
 */
const IDS = { folder: 1, boostAd: 2, boostOver: 3, attendance: 4 };

export async function askNotificationPermission(): Promise<boolean> {
  if (!isNative()) return false;
  try {
    const p = await LocalNotifications.checkPermissions();
    if (p.display === 'granted') return true;
    if (p.display === 'denied') return false;
    return (await LocalNotifications.requestPermissions()).display === 'granted';
  } catch {
    return false;
  }
}

export async function clearReminders(): Promise<void> {
  if (!isNative()) return;
  try {
    await LocalNotifications.cancel({ notifications: Object.values(IDS).map((id) => ({ id })) });
  } catch {
    /* plugin unavailable */
  }
}

/** Wall-clock times of the reminders for this state (only the ones in the future). */
export function reminderPlan(state: GameState, now: number): { id: number; at: number; title: string; body: string }[] {
  const plan: { id: number; at: number; title: string; body: string }[] = [];
  const shop = shopFolderStatus(state, now);
  if (shop.nextIn > 0) plan.push({ id: IDS.folder, at: now + shop.nextIn, title: t('notify.folderTitle'), body: t('notify.folderBody') });
  // Coffee Break: simulated time runs with the wall clock while the app is closed.
  const left = Math.max(0, state.boostUntil - state.time);
  const adIn = left - BALANCE.boostAdBelowSec * 1000;
  if (adIn > 0) plan.push({ id: IDS.boostAd, at: now + adIn, title: t('notify.boostAdTitle'), body: t('notify.boostAdBody') });
  if (left > 0) plan.push({ id: IDS.boostOver, at: now + left, title: t('notify.boostOverTitle'), body: t('notify.boostOverBody') });
  // Attendance: today if not claimed yet (when the reminder hour is still ahead), otherwise tomorrow.
  const at = new Date(now);
  at.setHours(ATTENDANCE_REMINDER_HOUR, 0, 0, 0);
  if (!attendanceStatus(state, now).canClaim || at.getTime() <= now) at.setDate(at.getDate() + 1);
  plan.push({ id: IDS.attendance, at: at.getTime(), title: t('notify.attendanceTitle'), body: t('notify.attendanceBody') });
  return plan;
}

export async function scheduleReminders(state: GameState): Promise<void> {
  if (!isNative() || !state.settings.notifications) return;
  try {
    if ((await LocalNotifications.checkPermissions()).display !== 'granted') return;
    await clearReminders();
    const plan = reminderPlan(state, Date.now());
    if (!plan.length) return;
    await LocalNotifications.schedule({
      notifications: plan.map((p) => ({ id: p.id, title: p.title, body: p.body, schedule: { at: new Date(p.at), allowWhileIdle: true } })),
    });
  } catch {
    /* plugin unavailable or blocked */
  }
}
