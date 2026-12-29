/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  plugins: [react()],
  base: './',
  // The game version (package.json) shown at the bottom of the shop.
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __ADS_LIVE__: JSON.stringify(process.env.SYNERGY_ADS === 'live'),
    // Release builds only; SYNERGY_ANALYTICS=1 turns it on to check the events in a test build.
    __ANALYTICS__: JSON.stringify(process.env.SYNERGY_ADS === 'live' || process.env.SYNERGY_ANALYTICS === '1'),
  },
  build: { outDir: 'dist', target: 'es2020' },
  test: { environment: 'node', include: ['tests/**/*.test.ts'], setupFiles: ['tests/setup.ts'] },
});
