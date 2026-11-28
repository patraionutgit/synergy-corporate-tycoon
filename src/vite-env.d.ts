/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "1" in debug builds: enables the hidden debug tools (see src/ui/debug.ts). */
  readonly VITE_DEBUG_TOOLS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
