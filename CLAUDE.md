# Synergy: Corporate Tycoon — notes for Claude

## Versioning (required)
- The game version lives in `package.json` (`version`). It is shown at the bottom of the shop and used as the Android versionName/versionCode.
- Bump it with every change you commit:
  - small change (fixes, tweaks, UI adjustments): patch, 1.0.1 → 1.0.2 → 1.0.3;
  - big change (new feature or system): minor, 1.0.x → 1.1.0, then 1.1.1, ...
- Mention the new version number to the user when reporting the change.

## Git
- The repo is on GitHub (private): https://github.com/patraionutgit/synergy-corporate-tycoon
- After every commit, push to `origin main`.
- Never commit secrets: keystores, keystore.properties, local .env files.
