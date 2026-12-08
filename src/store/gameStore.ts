import { CVS } from '../content/cvs';
import { buyBrand, launchCampaign } from '../engine/brand';
import { create } from 'zustand';
import { BALANCE } from '../content/balance';
import type { DeptId } from '../content/departments';
import type { AdvisorId } from '../content/advisors';
import {
  applyOffline,
  buy,
  buyCount,
  isPointlessBuy,
  chooseEvent,
  claimOkr,
  computeMods,
  headhunt,
  upgradeCv,
  upgradeVision,
  jobHop,
  activeOkrs,
  openPack,
  promote,
  tapGenerator,
  tick,
  type BuyAmount,
  type ShopFolder,
  buyAdvisorCard,
  buyInsightPack,
  openShopFolder,
  upgradeAdvisor,
  collectInsights,
  unlockTier,
  BUY_AMOUNTS,
  canWatchBoostAd,
  cvUnlockYear,
  attendanceStatus,
  claimAttendance,
  localDay,
  type AttendanceClaim,
  boostAdGainMs,
  type GameEvent,
  type GameState,
  type Mods,
  type OfflineReport,
  type OkrLetter,
  type CvDraw,
} from '../engine';
import { formatNumber } from '../engine/format';
import { t } from '../content/strings/i18n';
import { hapticLight, onAppStateChange, setupStatusBar } from '../services/platform';
import { askNotificationPermission, clearReminders, scheduleReminders } from '../services/notifications';
import { loadGame, saveGame, wipeSave } from '../services/persistence';
import { playSfx } from '../services/sound';
import { adService } from '../services/monetization';

export type Screen = 'office' | 'vision' | 'coworkers' | 'okrs' | 'event' | 'shop' | 'settings';

export type Modal =
  | { type: 'review' }
  | { type: 'jobhop' }
  | { type: 'welcome'; report: OfflineReport }
  | { type: 'pack'; draws: CvDraw[] }
  | { type: 'shopFolder'; folder: ShopFolder }
  | { type: 'attendance' }
  | { type: 'roleInfo'; dept: DeptId; tier: number }
  | { type: 'newCvs'; ids: string[]; year: number }
  | { type: 'attendanceReward'; claim: AttendanceClaim }
  | { type: 'kpi'; okrId: string }
  | { type: 'recruit' }
  | { type: 'headhunt' }
  | { type: 'cv'; id: string }
  | { type: 'boost' }
  | { type: 'confirmBuy'; dept: DeptId; tier: number }
  /** OKR letter: closed until opened (then `letter` holds the rewards). */
  | { type: 'letter'; okrId: string; letter?: OkrLetter };

export interface Floater {
  id: number;
  dept: DeptId;
  tier: number;
  text: string;
  crit?: boolean;
}

export interface Toast {
  id: number;
  text: string;
}

interface Store {
  game: GameState;
  rev: number;
  ready: boolean;
  screen: Screen;
  dept: DeptId;
  buyAmount: BuyAmount;
  modal: Modal | null;
  floaters: Floater[];
  toasts: Toast[];

  setScreen(s: Screen): void;
  setDept(d: DeptId): void;
  cycleBuyAmount(): void;
  setBuyAmount(a: BuyAmount): void;
  openModal(m: Modal | null): void;

  hire(dept: DeptId, tier: number, force?: boolean): void;
  /** "Yes" on the pointless-purchase warning: buys and keeps the warning quiet for an hour. */
  confirmPointlessBuy(dept: DeptId, tier: number): void;
  buyBrandLevel(): void;
  launchCampaign(dept: DeptId): void;
  unlockTier(dept: DeptId, tier: number): void;
  openShopFolder(): void;
  claimAttendance(): void;
  buyInsightPack(id: 'small' | 'big'): void;
  buyAdvisorCard(id: AdvisorId): void;
  upgradeAdvisor(id: AdvisorId): void;
  collectInsights(dept: DeptId, tier: number): void;
  tap(dept: DeptId, tier: number): void;
  openLetter(okrId: string): void;
  closeModal(): void;
  restoreBackup(state: GameState): void;
  upgradeVisionLevel(dept: DeptId): void;
  claim(id: string): void;
  acceptPromotion(): void;
  doJobHop(): void;
  recruit(): void;
  headhuntCv(id: string): void;
  upgradeCv(id: string): void;
  answerEvent(choice: string): void;
  coffeeBreak(): Promise<void>;
  updateSettings(patch: Partial<GameState['settings']>): void;
  advanceTutorial(to?: number): void;
  resetSave(): Promise<void>;
  toast(text: string): void;
  bump(): void;
}

// Engine state is mutated in place; `rev` tells subscribers something changed.
let mods: Mods | null = null;
export const getMods = (): Mods => (mods ??= computeMods(useGameStore.getState().game));

let floaterId = 0;
/** Completed OKRs waiting to show their letter (one modal at a time). */
const pendingLetters: string[] = [];
let pendingReview = false;
let lastFloater = 0;

function showNextLetter(): void {
  const st = useGameStore.getState();
  if (st.modal) return;
  if (pendingReview) {
    pendingReview = false;
    st.openModal({ type: 'review' });
    return;
  }
  const active = new Set(activeOkrs(st.game).map((o) => o.id));
  while (pendingLetters.length) {
    const id = pendingLetters.shift()!;
    if (active.has(id) && !st.game.okrClaimed.includes(id)) {
      st.openModal({ type: 'letter', okrId: id });
      return;
    }
  }
}

export const useGameStore = create<Store>((set, get) => {
  const g = () => get().game;
  const fx = (name: Parameters<typeof playSfx>[0]) => playSfx(name, g().settings.sound);
  const commit = () => {
    mods = computeMods(g());
    set((s) => ({ rev: s.rev + 1 }));
  };

  return {
    game: undefined as unknown as GameState,
    rev: 0,
    ready: false,
    screen: 'office',
    dept: 'kitchen',
    buyAmount: 1,
    modal: null,
    floaters: [],
    toasts: [],

    setScreen: (screen) => {
      fx('tap');
      set({ screen });
    },
    setDept: (dept) => set({ dept }),
    setBuyAmount: (a) => set({ buyAmount: a }),
    cycleBuyAmount: () => {
      const next = BUY_AMOUNTS[(BUY_AMOUNTS.indexOf(get().buyAmount) + 1) % BUY_AMOUNTS.length];
      fx('tap');
      set({ buyAmount: next });
    },
    openModal: (modal) => set({ modal }),
    closeModal: () => {
      set({ modal: null });
      showNextLetter();
      maybePromptAttendance();
    },
    claimAttendance: () => {
      const claim = claimAttendance(g(), Date.now());
      if (claim) {
        fx('pack');
        set({ modal: { type: 'attendanceReward', claim } });
        void saveGame(g());
      } else fx('error');
      commit();
    },

    collectInsights: (dept, tier) => {
      if (collectInsights(g(), dept, tier) > 0) {
        fx('claim');
        void hapticLight(g().settings.haptics);
      }
      commit();
    },
    openShopFolder: () => {
      const folder = openShopFolder(g(), Date.now());
      if (folder) {
        fx('pack');
        set({ modal: { type: 'shopFolder', folder } });
        void saveGame(g());
      } else fx('error');
      commit();
    },
    buyInsightPack: (id) => {
      const n = buyInsightPack(g(), id);
      fx(n > 0 ? 'claim' : 'error');
      if (n > 0) get().toast(t('shop.packBought', { n: formatNumber(n, g().settings.notation) }));
      commit();
    },
    buyAdvisorCard: (id) => {
      fx(buyAdvisorCard(g(), id) ? 'claim' : 'error');
      commit();
    },
    upgradeAdvisor: (id) => {
      const ok = upgradeAdvisor(g(), id);
      fx(ok ? 'promote' : 'error');
      if (ok) void hapticLight(g().settings.haptics);
      commit();
    },
    unlockTier: (dept, tier) => {
      const ok = unlockTier(g(), dept, tier);
      fx(ok ? 'promote' : 'error');
      if (ok) void hapticLight(g().settings.haptics);
      commit();
    },
    hire: (dept, tier, force) => {
      if (!force && get().modal) return;
      const want = buyCount(g(), dept, tier, get().buyAmount, getMods());
      if (!force && Date.now() >= (g().buyWarnUntil ?? 0) && isPointlessBuy(g(), dept, tier, want)) {
        set({ modal: { type: 'confirmBuy', dept, tier } });
        return;
      }
      const events: GameEvent[] = [];
      const n = buy(g(), dept, tier, get().buyAmount, getMods(), events);
      handleEvents(events);
      if (n.gt(0)) {
        fx('buy');
        void hapticLight(g().settings.haptics);
        if (g().tutorialStep === 3 && dept === 'kitchen') get().advanceTutorial(4);
      } else fx('error');
      commit();
    },
    buyBrandLevel: () => {
      const ok = buyBrand(g());
      fx(ok ? 'promote' : 'error');
      if (ok) void hapticLight(g().settings.haptics);
      commit();
    },
    launchCampaign: (dept) => {
      const ok = launchCampaign(g(), dept, getMods());
      fx(ok ? 'claim' : 'error');
      if (ok) void hapticLight(g().settings.haptics);
      commit();
    },
    confirmPointlessBuy: (dept, tier) => {
      g().buyWarnUntil = Date.now() + 3600_000;
      set({ modal: null });
      get().hire(dept, tier, true);
    },
    tap: (dept, tier) => {
      if (tapGenerator(g(), dept, tier, getMods())) {
        fx('tap');
        if (g().tutorialStep === 2) get().advanceTutorial(3);
      }
      commit();
    },
    upgradeVisionLevel: (dept) => {
      const ok = upgradeVision(g(), dept);
      fx(ok ? 'promote' : 'error');
      if (ok) void hapticLight(g().settings.haptics);
      commit();
    },
    claim: (id) => {
      // Claiming happens by opening the letter.
      if (g().okrDone.includes(id)) set({ modal: { type: 'letter', okrId: id } });
    },
    openLetter: (okrId) => {
      const out: GameEvent[] = [];
      const letter = claimOkr(g(), okrId, out);
      if (letter) {
        fx('pack');
        void hapticLight(g().settings.haptics);
        set({ modal: { type: 'letter', okrId, letter } });
      }
      commit();
    },
    restoreBackup: (state) => {
      state.lastWall = Date.now();
      mods = null;
      pendingLetters.length = 0;
      set({ game: state, modal: null, screen: 'office', dept: 'kitchen', floaters: [] });
      void saveGame(state);
      get().toast(t('settings.backupRestored'));
      commit();
    },
    acceptPromotion: () => {
      if (promote(g())) {
        fx('promote');
        // CVs that start dropping this year are shown right away.
        const year = g().years;
        const ids = CVS.filter((c) => cvUnlockYear(c.id) === year).map((c) => c.id);
        set({ modal: ids.length ? { type: 'newCvs', ids, year } : null, screen: 'office', dept: 'kitchen' });
        void saveGame(g());
      }
      commit();
    },
    doJobHop: () => {
      if (jobHop(g()) > 0) {
        fx('promote');
        set({ modal: null, screen: 'office', dept: 'kitchen' });
        void saveGame(g());
      }
      commit();
    },
    recruit: () => {
      const draws = openPack(g());
      if (draws) {
        fx('pack');
        set({ modal: { type: 'pack', draws } });
      } else fx('error');
      commit();
    },
    headhuntCv: (id) => {
      fx(headhunt(g(), id) ? 'claim' : 'error');
      commit();
    },
    upgradeCv: (id) => {
      const ok = upgradeCv(g(), id);
      fx(ok ? 'promote' : 'error');
      if (ok) void hapticLight(g().settings.haptics);
      commit();
    },
    answerEvent: (choice) => {
      const out: GameEvent[] = [];
      chooseEvent(g(), choice, getMods(), out);
      fx('claim');
      commit();
    },
    coffeeBreak: async () => {
      if (!canWatchBoostAd(g())) return;
      const res = await adService.showRewarded('coffeeBreak');
      if (res === 'failed') get().toast(t('boost.adFailed'));
      if (res !== 'skipped') {
        const s = g();
        s.boostUntil = Math.max(s.boostUntil, s.time) + boostAdGainMs(s);
        fx('promote');
      }
      set({ modal: null });
      commit();
    },
    updateSettings: (patch) => {
      Object.assign(g().settings, patch);
      void saveGame(g());
      commit();
    },
    advanceTutorial: (to) => {
      const s = g();
      s.tutorialStep = to ?? s.tutorialStep + 1;
      commit();
    },
    resetSave: async () => {
      await wipeSave();
      const { state } = await loadGame();
      mods = null;
      set({ game: state, modal: null, screen: 'office', dept: 'kitchen', floaters: [], toasts: [] });
      commit();
    },
    toast: (text) => {
      const id = ++floaterId;
      set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text }] }));
      setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), 3500);
    },
    bump: commit,
  };
});

function handleEvents(events: GameEvent[]): void {
  const store = useGameStore.getState();
  const s = store.game;
  for (const e of events) {
    switch (e.type) {
      case 'payout': {
        // Floating "+work" over the current department, at most ~2 per second.
        // Critical strikes (luck, x3) always show, on their own row, in red.
        const now = performance.now();
        if (e.units.lte(0) || e.dept !== store.dept || store.screen !== 'office') break;
        if (!e.lucky && now - lastFloater < 450) break;
        if (!e.lucky) lastFloater = now;
        const id = ++floaterId;
        const text = e.lucky ? `${t('office.crit', { x: e.mult ?? 3 })} +${formatNumber(e.units, s.settings.notation)}` : `+${formatNumber(e.units, s.settings.notation)}`;
        useGameStore.setState((st) => ({ floaters: [...st.floaters.slice(-7), { id, dept: e.dept, tier: e.tier ?? 0, text, crit: e.lucky }] }));
        setTimeout(() => useGameStore.setState((st) => ({ floaters: st.floaters.filter((f) => f.id !== id) })), 1300);
        break;
      }
      case 'okrDone':
        // The KPI tile turns into a folder; the player opens it when they want.
        playSfx('claim', s.settings.sound);
        break;
      case 'eventStart':
        playSfx('tap', s.settings.sound);
        break;
      case 'automationEnded':
        store.toast(t('events.automationEnded'));
        break;
      case 'levelUp':
        // The Insights wait on the role's badge until tapped.
        break;
      default:
        break;
    }
  }
}

// ── Game loop: rAF render, fixed 100 ms simulation steps with an accumulator ──

let running = false;
let acc = 0;
let lastFrame = 0;
let lastSave = 0;
let lastCommit = 0;
let lastMorale = 100;

function frame(now: number): void {
  if (!running) return;
  const store = useGameStore.getState();
  const s = store.game;
  const dtFrame = now - lastFrame;
  lastFrame = now;
  if (dtFrame > 5000) {
    // Tab was throttled: treat the gap like a short vacation.
    resumeFromBackground();
  } else {
    acc += dtFrame;
    const out: GameEvent[] = [];
    let steps = 0;
    while (acc >= BALANCE.tickMs && steps < 50) {
      mods = tick(s, BALANCE.tickMs, out);
      acc -= BALANCE.tickMs;
      steps++;
    }
    if (steps) {
      s.lastWall = Date.now();
      if (lastMorale >= BALANCE.moraleLowThreshold && s.morale < BALANCE.moraleLowThreshold) {
        store.toast(t('hr.morale', { n: Math.round(s.morale) }));
      }
      lastMorale = s.morale;
      handleEvents(out);
      // Re-render at most ~10 times per second (one per sim step is enough).
      if (now - lastCommit >= 90) {
        lastCommit = now;
        useGameStore.setState((st) => ({ rev: st.rev + 1 }));
      }
    }
  }
  if (now - lastSave > 10_000) {
    lastSave = now;
    void saveGame(s);
  }
  requestAnimationFrame(frame);
}

// The attendance window opens by itself once a day (when nothing else is on screen).
let attendancePromptDay = 0;
function maybePromptAttendance(): void {
  const st = useGameStore.getState();
  if (st.modal || !st.game) return;
  const now = Date.now();
  if (attendancePromptDay === localDay(now) || !attendanceStatus(st.game, now).canClaim) return;
  attendancePromptDay = localDay(now);
  st.openModal({ type: 'attendance' });
}

export function resumeFromBackground(): void {
  const store = useGameStore.getState();
  const s = store.game;
  const elapsed = Date.now() - s.lastWall;
  acc = 0;
  if (elapsed <= 0) return; // clock rolled back: ignore
  const report = applyOffline(s, elapsed);
  s.lastWall = Date.now();
  mods = computeMods(s);
  if (report && report.awaySec >= BALANCE.offlineMinSec && !store.modal) {
    store.openModal({ type: 'welcome', report });
  }
  maybePromptAttendance();
  store.bump();
}

export async function bootGame(): Promise<void> {
  void setupStatusBar();
  const { state, fresh } = await loadGame();
  // Saves from before the 12 h Coffee Break cap may hold more.
  state.boostUntil = Math.min(state.boostUntil, state.time + BALANCE.boostMaxSec * 1000);
  useGameStore.setState({ game: state, ready: true });
  mods = computeMods(state);
  if (!fresh) resumeFromBackground();
  running = true;
  lastFrame = performance.now();
  lastSave = lastFrame;
  requestAnimationFrame(frame);

  if (state.settings.notifications) void askNotificationPermission();
  onAppStateChange((active) => {
    const st = useGameStore.getState().game;
    if (!active) {
      void saveGame(st);
      void scheduleReminders(st);
      running = false;
    } else if (!running) {
      void clearReminders();
      resumeFromBackground();
      running = true;
      lastFrame = performance.now();
      requestAnimationFrame(frame);
    }
  });
  window.addEventListener('beforeunload', () => void saveGame(useGameStore.getState().game));
}

/** Subscribe to a derived primitive of the game state (re-renders only when it changes). */
export function useGame<T>(selector: (s: GameState) => T): T {
  return useGameStore((st) => {
    void st.rev;
    return selector(st.game);
  });
}
