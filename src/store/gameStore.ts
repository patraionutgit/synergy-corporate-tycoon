import { create } from 'zustand';
import { BALANCE } from '../content/balance';
import type { DeptId } from '../content/departments';
import {
  activateAutomation,
  applyOffline,
  buy,
  chooseEvent,
  claimOkr,
  computeMods,
  headhunt,
  jobHop,
  activeOkrs,
  addVis,
  D,
  openPack,
  promote,
  tapGenerator,
  tick,
  toggleBench,
  upgradeCard,
  upgradeGen,
  type BuyAmount,
  type GameEvent,
  type GameState,
  type Mods,
  type OfflineReport,
  type OkrLetter,
  type PackCard,
} from '../engine';
import { formatNumber } from '../engine/format';
import { t } from '../content/strings/i18n';
import { hapticLight, onAppStateChange, setupStatusBar } from '../services/platform';
import { loadGame, saveGame, wipeSave } from '../services/persistence';
import { playSfx } from '../services/sound';
import { adService } from '../services/monetization';

export type Screen = 'office' | 'coworkers' | 'okrs' | 'event' | 'shop' | 'settings';

export type Modal =
  | { type: 'review' }
  | { type: 'jobhop' }
  | { type: 'welcome'; report: OfflineReport }
  | { type: 'pack'; cards: PackCard[] }
  | { type: 'recruit' }
  | { type: 'headhunt' }
  | { type: 'card'; id: string }
  | { type: 'upgradeGen'; dept: DeptId; tier: number }
  | { type: 'boost' }
  /** OKR letter: closed until opened (then `letter` holds the rewards). */
  | { type: 'letter'; okrId: string; letter?: OkrLetter };

export interface Floater {
  id: number;
  dept: DeptId;
  text: string;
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
  openModal(m: Modal | null): void;

  hire(dept: DeptId, tier: number): void;
  tap(dept: DeptId, tier: number): void;
  openLetter(okrId: string): void;
  closeModal(): void;
  restoreBackup(state: GameState): void;
  debugAddVis(amount: number): void;
  upgradeGenerator(dept: DeptId, tier: number): boolean;
  claim(id: string): void;
  acceptPromotion(): void;
  doJobHop(): void;
  recruit(): void;
  headhuntCard(id: string): void;
  upgradeCoworker(id: string): void;
  benchCoworker(id: string): void;
  automate(id: string): void;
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
    dept: 'comms',
    buyAmount: 1,
    modal: null,
    floaters: [],
    toasts: [],

    setScreen: (screen) => {
      fx('tap');
      set({ screen });
    },
    setDept: (dept) => set({ dept }),
    cycleBuyAmount: () => {
      const order: BuyAmount[] = [1, 10, 'max'];
      const next = order[(order.indexOf(get().buyAmount) + 1) % order.length];
      fx('tap');
      set({ buyAmount: next });
    },
    openModal: (modal) => set({ modal }),
    closeModal: () => {
      set({ modal: null });
      showNextLetter();
    },

    hire: (dept, tier) => {
      const n = buy(g(), dept, tier, get().buyAmount, getMods());
      if (n.gt(0)) {
        fx('buy');
        void hapticLight(g().settings.haptics);
        if (g().tutorialStep === 3 && dept === 'comms') get().advanceTutorial(4);
      } else fx('error');
      commit();
    },
    tap: (dept, tier) => {
      if (tapGenerator(g(), dept, tier, getMods())) {
        fx('tap');
        if (g().tutorialStep === 2) get().advanceTutorial(3);
      }
      commit();
    },
    upgradeGenerator: (dept, tier) => {
      const ok = upgradeGen(g(), dept, tier);
      fx(ok ? 'buy' : 'error');
      if (ok) void hapticLight(g().settings.haptics);
      commit();
      return ok;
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
        if (out.some((e) => e.type === 'reviewReady')) pendingReview = true;
        // OKRs that were already completed before they became active get their letter next.
        for (const o of activeOkrs(g())) if (g().okrDone.includes(o.id) && !pendingLetters.includes(o.id)) pendingLetters.push(o.id);
      }
      commit();
    },
    restoreBackup: (state) => {
      state.lastWall = Date.now();
      mods = null;
      pendingLetters.length = 0;
      set({ game: state, modal: null, screen: 'office', dept: 'comms', floaters: [] });
      void saveGame(state);
      get().toast(t('settings.backupRestored'));
      commit();
    },
    debugAddVis: (amount) => {
      addVis(g(), D(amount));
      commit();
    },
    acceptPromotion: () => {
      if (promote(g())) {
        fx('promote');
        set({ modal: null, screen: 'office', dept: 'comms' });
        void saveGame(g());
      }
      commit();
    },
    doJobHop: () => {
      if (jobHop(g()) > 0) {
        fx('promote');
        set({ modal: null, screen: 'office', dept: 'comms' });
        void saveGame(g());
      }
      commit();
    },
    recruit: () => {
      const cards = openPack(g());
      if (cards) {
        fx('pack');
        set({ modal: { type: 'pack', cards } });
      } else fx('error');
      commit();
    },
    headhuntCard: (id) => {
      fx(headhunt(g(), id) ? 'claim' : 'error');
      commit();
    },
    upgradeCoworker: (id) => {
      fx(upgradeCard(g(), id) ? 'promote' : 'error');
      commit();
    },
    benchCoworker: (id) => {
      toggleBench(g(), id);
      fx('tap');
      commit();
    },
    automate: (id) => {
      fx(activateAutomation(g(), id) ? 'claim' : 'error');
      commit();
    },
    answerEvent: (choice) => {
      const out: GameEvent[] = [];
      chooseEvent(g(), choice, getMods(), out);
      fx('claim');
      commit();
    },
    coffeeBreak: async () => {
      const res = await adService.showRewarded('coffeeBreak');
      if (res === 'failed') get().toast(t('boost.adFailed'));
      if (res !== 'skipped') {
        const s = g();
        s.boostUntil = Math.max(s.boostUntil, s.time) + BALANCE.boostDurationSec * 1000;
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
      set({ game: state, modal: null, screen: 'office', dept: 'comms', floaters: [], toasts: [] });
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
        // Floating "+VIS" over the current department, at most ~2 per second.
        const now = performance.now();
        if (e.vis.lte(0) || e.dept !== store.dept || store.screen !== 'office' || now - lastFloater < 450) break;
        lastFloater = now;
        const id = ++floaterId;
        const text = `+${formatNumber(e.vis, s.settings.notation)}`;
        useGameStore.setState((st) => ({ floaters: [...st.floaters.slice(-5), { id, dept: e.dept, text }] }));
        setTimeout(() => useGameStore.setState((st) => ({ floaters: st.floaters.filter((f) => f.id !== id) })), 1300);
        break;
      }
      case 'okrDone':
        playSfx('claim', s.settings.sound);
        pendingLetters.push(e.id);
        showNextLetter();
        break;
      case 'eventStart':
        playSfx('tap', s.settings.sound);
        break;
      case 'automationEnded':
        store.toast(t('events.automationEnded'));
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
  store.bump();
}

export async function bootGame(): Promise<void> {
  void setupStatusBar();
  const { state, fresh } = await loadGame();
  useGameStore.setState({ game: state, ready: true });
  mods = computeMods(state);
  if (!fresh) resumeFromBackground();
  running = true;
  lastFrame = performance.now();
  lastSave = lastFrame;
  requestAnimationFrame(frame);

  onAppStateChange((active) => {
    const st = useGameStore.getState().game;
    if (!active) {
      void saveGame(st);
      running = false;
    } else if (!running) {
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
