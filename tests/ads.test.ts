import { beforeEach, describe, expect, it, vi } from 'vitest';

/** Fake AdMob plugin: `play` decides which events a shown ad sends. */
const fake = vi.hoisted(() => ({
  listeners: {} as Record<string, ((x?: unknown) => void)[]>,
  play: (() => undefined) as () => void,
  loadOk: true,
}));
const emit = (name: string) => (fake.listeners[name] ?? []).slice().forEach((f) => f());

vi.mock('../src/services/platform', () => ({ isNative: () => true }));
vi.mock('../src/services/analytics', () => ({ applyAnalyticsConsent: async () => undefined }));
vi.mock('@capacitor-community/admob', () => ({
  AdmobConsentStatus: { REQUIRED: 'REQUIRED', OBTAINED: 'OBTAINED', NOT_REQUIRED: 'NOT_REQUIRED' },
  BannerAdPluginEvents: { SizeChanged: 'size', FailedToLoad: 'bannerFailed' },
  BannerAdPosition: { BOTTOM_CENTER: 'BOTTOM_CENTER' },
  BannerAdSize: { ADAPTIVE_BANNER: 'ADAPTIVE_BANNER' },
  MaxAdContentRating: { Teen: 'Teen' },
  RewardAdPluginEvents: { Rewarded: 'reward', Dismissed: 'dismissed', FailedToShow: 'failedToShow' },
  AdMob: {
    addListener: async (name: string, f: () => void) => {
      (fake.listeners[name] ??= []).push(f);
      return { remove: async () => void (fake.listeners[name] = fake.listeners[name].filter((x) => x !== f)) };
    },
    requestConsentInfo: async () => ({ status: 'NOT_REQUIRED' }),
    initialize: async () => undefined,
    showBanner: async () => undefined,
    prepareRewardVideoAd: async () => {
      if (!fake.loadOk) throw new Error('no fill');
    },
    showRewardVideoAd: async () => fake.play(),
  },
}));

describe('rewarded ads', () => {
  let ads: typeof import('../src/services/ads');
  beforeEach(async () => {
    vi.resetModules();
    fake.listeners = {};
    fake.loadOk = true;
    const el = { style: {}, getBoundingClientRect: () => ({ height: 0 }), remove: () => undefined };
    vi.stubGlobal('document', { documentElement: { style: {} }, createElement: () => el, body: { appendChild: () => undefined } });
    ads = await import('../src/services/ads');
    await ads.initAds();
  });

  it('pay only when watched to the end', async () => {
    fake.play = () => {
      emit('reward');
      emit('dismissed');
    };
    expect(await ads.showRewarded()).toBe('rewarded');
    fake.play = () => emit('dismissed');
    expect(await ads.showRewarded()).toBe('skipped');
    fake.play = () => emit('failedToShow');
    expect(await ads.showRewarded()).toBe('failed');
    expect(fake.listeners.reward).toHaveLength(0);
  });

  it('pay nothing when there is no ad', async () => {
    fake.play = () => emit('dismissed');
    fake.loadOk = false;
    await ads.showRewarded(); // uses the ad loaded at the start
    expect(await ads.showRewarded()).toBe('failed');
  });
});
