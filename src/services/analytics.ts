import { registerPlugin } from '@capacitor/core';
import type { FirebaseAnalyticsPlugin } from '@capacitor-firebase/analytics';
import { RANKS } from '../content/ranks';
import type { GameState } from '../engine';
import { isNative } from './platform';

/**
 * Firebase Analytics: how many people play, how long each year takes, and what
 * they do with ads and emails. The names match the custom dimensions in
 * docs/firebase-prompt.md; renaming one here breaks its report.
 *
 * Off until the consent answer is known (the manifest starts it disabled), and
 * always off in test builds, so our own testing does not count.
 */
const ON = __ANALYTICS__;

/** The plugin's native side only: its web version would pull in the whole Firebase SDK. */
const FirebaseAnalytics = registerPlugin<FirebaseAnalyticsPlugin>('FirebaseAnalytics');

/** Reads the consent answers Google's message stores on the phone (MainActivity's ConsentPlugin). */
const Consent = registerPlugin<{ getPurposes(): Promise<{ purposes: string }> }>('Consent');

/** IAB purposes 1 (store on the device) and 9 (understand audiences through statistics). */
export const allowsAnalytics = (purposes: string): boolean => purposes[0] === '1' && purposes[8] === '1';

/** Turns Analytics on or off after the consent check. `needed` = the player was asked. */
export async function applyAnalyticsConsent(needed: boolean): Promise<void> {
  if (!isNative()) return;
  try {
    const enabled = ON && (!needed || allowsAnalytics((await Consent.getPurposes()).purposes));
    await FirebaseAnalytics.setEnabled({ enabled });
  } catch (e) {
    console.warn('Analytics consent failed', e);
  }
}

type Params = Record<string, string | number>;

function log(name: string, params: Params = {}): void {
  if (!ON || !isNative()) return;
  FirebaseAnalytics.logEvent({ name, params }).catch(() => undefined);
}

const rankId = (rank: number) => RANKS[rank].id;

/** Year and rank on the player, so every report can be split by them. */
export function trackPlayer(s: GameState): void {
  if (!ON || !isNative()) return;
  FirebaseAnalytics.setUserProperty({ key: 'current_year', value: String(s.years) }).catch(() => undefined);
  FirebaseAnalytics.setUserProperty({ key: 'current_rank', value: rankId(s.rank) }).catch(() => undefined);
}

/** Numbers of the year that is ending; call before the promotion resets them. */
export function yearSummary(s: GameState): Params {
  return {
    career_year: s.years,
    rank: rankId(s.rank),
    active_seconds: Math.round(s.stats.activeMs / 1000),
    total_hours: Math.round((s.time - s.life.rankStartTime) / 36_000) / 100,
    taps: Object.values(s.stats.taps).reduce((a, n) => a + n, 0),
  };
}

export const track = {
  yearCompleted: (summary: Params) => log('year_completed', summary),
  jobHop: (year: number) => log('job_hop', { career_year: year }),
  tutorialStep: (step: number, last: boolean) => log(last ? 'tutorial_complete' : 'tutorial_step', { tutorial_step: step }),
  roleUnlocked: (s: GameState, department: string, tier: number) => log('role_unlocked', { department, role_number: tier + 1, career_year: s.years }),
  bonusAd: (s: GameState, placement: string, result: string) => log('bonus_ad', { placement, result, career_year: s.years }),
  emailClaimed: (s: GameState, bonus: string, ad: boolean) => log('email_claimed', { bonus, with_ad: ad ? 'yes' : 'no', career_year: s.years }),
  screen: (name: string) => {
    if (ON && isNative()) FirebaseAnalytics.setCurrentScreen({ screenName: name }).catch(() => undefined);
  },
};
