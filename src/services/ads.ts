import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  MaxAdContentRating,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import config from '../../ads.config.json';
import { applyAnalyticsConsent } from './analytics';
import { isNative } from './platform';

/**
 * AdMob: a banner under the game and rewarded videos. Real ads only show in
 * release builds with the IDs from ads.config.json; every other build uses
 * Google's test ads (tapping your own real ads gets an AdMob account banned).
 */
const LIVE = __ADS_LIVE__ && !!config.bannerId && !!config.rewardedId;
const BANNER_ID = LIVE ? config.bannerId : 'ca-app-pub-3940256099942544/9214589741';
const REWARDED_ID = LIVE ? config.rewardedId : 'ca-app-pub-3940256099942544/5224354917';

const RETRY_MS = 60_000;
/** Google drops a loaded rewarded ad after an hour. */
const REWARDED_MAX_AGE_MS = 55 * 60_000;
const LOAD_TIMEOUT_MS = 12_000;

export type AdResult = 'rewarded' | 'skipped' | 'failed';

let started = false;
let consentOk = false;
let consentAsked = false;
let bannerOn = false;
let loadedAt = 0;
let loading: Promise<boolean> | null = null;
let showing = false;

/**
 * Moves the game up so the banner sits under it, above the navigation bar. env() stays
 * live: a full-screen ad hides that bar for a while, so a measured value could be wrong.
 */
function setBannerSpace(height: number): void {
  const root = document.documentElement.style;
  root.setProperty('--ad-h', height > 0 ? `calc(${height}px + env(safe-area-inset-bottom, 0px))` : '0px');
  if (height > 0) root.setProperty('--safe-bottom', '0px');
  else root.removeProperty('--safe-bottom');
}

function safeBottom(): number {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-bottom,0px)';
  document.body.appendChild(probe);
  const h = probe.getBoundingClientRect().height;
  probe.remove();
  return h;
}

/** Google's consent message (EEA, UK...). Without an answer no ads are requested. */
async function askConsent(): Promise<boolean> {
  try {
    let info = await AdMob.requestConsentInfo();
    if (info.status === AdmobConsentStatus.REQUIRED && info.isConsentFormAvailable) info = await AdMob.showConsentForm();
    consentAsked = info.status === AdmobConsentStatus.OBTAINED;
    const ok = consentAsked || info.status === AdmobConsentStatus.NOT_REQUIRED;
    if (ok) void applyAnalyticsConsent(consentAsked);
    return ok;
  } catch (e) {
    console.warn('Ad consent failed', e);
    return !LIVE; // the test account has no consent message
  }
}

async function showBanner(): Promise<void> {
  if (bannerOn) return;
  bannerOn = true;
  try {
    await AdMob.showBanner({ adId: BANNER_ID, adSize: BannerAdSize.ADAPTIVE_BANNER, position: BannerAdPosition.BOTTOM_CENTER, margin: Math.round(safeBottom()) });
  } catch (e) {
    console.warn('Banner failed', e);
    bannerOn = false;
    setTimeout(() => void showBanner(), RETRY_MS);
  }
}

function loadRewarded(): Promise<boolean> {
  if (loadedAt && Date.now() - loadedAt < REWARDED_MAX_AGE_MS) return Promise.resolve(true);
  loading ??= AdMob.prepareRewardVideoAd({ adId: REWARDED_ID })
    .then(() => {
      loadedAt = Date.now();
      return true;
    })
    .catch(() => false)
    .finally(() => (loading = null));
  return loading;
}

async function start(): Promise<void> {
  consentOk = await askConsent();
  if (!consentOk) {
    setTimeout(() => void start(), RETRY_MS);
    return;
  }
  await AdMob.initialize({ maxAdContentRating: MaxAdContentRating.Teen });
  void showBanner();
  void loadRewarded();
}

/** Asks for consent, then starts the banner and loads the first rewarded ad. Does nothing in a browser. */
export async function initAds(): Promise<void> {
  if (started || !isNative()) return;
  started = true;
  try {
    await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (size) => setBannerSpace(size.height));
    await AdMob.addListener(BannerAdPluginEvents.FailedToLoad, () => {
      bannerOn = false;
      setTimeout(() => void showBanner(), RETRY_MS);
    });
    await start();
  } catch (e) {
    console.warn('Ads did not start', e);
  }
}

const timeout = (ms: number) => new Promise<boolean>((r) => setTimeout(() => r(false), ms));

/** Plays a rewarded ad. Only 'rewarded' may pay the bonus. A browser (development) has no ads and just pays. */
export async function showRewarded(): Promise<AdResult> {
  if (!isNative()) return 'rewarded';
  if (!consentOk || showing) return 'failed';
  showing = true;
  try {
    if (!(await Promise.race([loadRewarded(), timeout(LOAD_TIMEOUT_MS)]))) return 'failed';
    return await playRewarded();
  } finally {
    showing = false;
    void loadRewarded();
  }
}

async function playRewarded(): Promise<AdResult> {
  let earned = false;
  let done: (r: AdResult) => void = () => undefined;
  const result = new Promise<AdResult>((r) => (done = r));
  const handles = await Promise.all([
    AdMob.addListener(RewardAdPluginEvents.Rewarded, () => (earned = true)),
    AdMob.addListener(RewardAdPluginEvents.Dismissed, () => done(earned ? 'rewarded' : 'skipped')),
    AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => done('failed')),
  ]);
  loadedAt = 0; // an ad plays once
  // Its promise only resolves when the reward is earned, so the events above decide.
  AdMob.showRewardVideoAd().catch(() => done('failed'));
  const r = await result;
  handles.forEach((h) => void h.remove());
  return r;
}

/** Players who saw the consent message can change their answer in Settings. */
export const canChangeAdConsent = (): boolean => consentAsked;

export async function changeAdConsent(): Promise<void> {
  await AdMob.resetConsentInfo();
  consentOk = await askConsent();
  loadedAt = 0;
  if (consentOk) void loadRewarded();
  else {
    await AdMob.removeBanner();
    bannerOn = false;
    setTimeout(() => void start(), RETRY_MS);
  }
}
