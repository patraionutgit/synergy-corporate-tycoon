/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "1" in debug builds: enables the hidden debug tools (see src/ui/debug.ts). */
  readonly VITE_DEBUG_TOOLS?: string;
}

/** Game version from package.json (bump it with every change: 1.0.x small, 1.x.0 big). */
declare const __APP_VERSION__: string;

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
