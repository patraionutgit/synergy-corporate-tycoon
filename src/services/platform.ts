import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { App } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';

export const isNative = () => Capacitor.isNativePlatform();

// ── Storage: Capacitor Preferences on device, localStorage in the browser ──

export interface KeyValueStore {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

const localStore: KeyValueStore = {
  async get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* storage full or blocked */
    }
  },
  async remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

const prefsStore: KeyValueStore = {
  async get(key) {
    return (await Preferences.get({ key })).value;
  },
  async set(key, value) {
    await Preferences.set({ key, value });
  },
  async remove(key) {
    await Preferences.remove({ key });
  },
};

export const storage: KeyValueStore = isNative() ? prefsStore : localStore;

// ── Haptics ──

export async function hapticLight(enabled: boolean): Promise<void> {
  if (!enabled || !isNative()) return;
  try {
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {
    /* device without vibrator */
  }
}

// ── App lifecycle (pause / resume) ──

export function onAppStateChange(cb: (active: boolean) => void): () => void {
  if (isNative()) {
    const handle = App.addListener('appStateChange', ({ isActive }) => cb(isActive));
    return () => {
      void handle.then((h) => h.remove());
    };
  }
  const onVis = () => cb(document.visibilityState === 'visible');
  document.addEventListener('visibilitychange', onVis);
  return () => document.removeEventListener('visibilitychange', onVis);
}

export function onBackButton(cb: () => boolean): () => void {
  if (!isNative()) return () => undefined;
  const handle = App.addListener('backButton', () => {
    if (!cb()) void App.minimizeApp();
  });
  return () => {
    void handle.then((h) => h.remove());
  };
}

/** Dark top bar colour behind the status bar icons. */
export async function setupStatusBar(): Promise<void> {
  if (!isNative()) return;
  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#444A55' });
  } catch {
    /* not supported on this Android version */
  }
}
