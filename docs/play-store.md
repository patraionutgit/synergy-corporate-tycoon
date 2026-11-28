# Google Play notes

## Data safety form (current MVP)

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **No** |
| Is all user data encrypted in transit? | Not applicable (no data leaves the device) |
| Do you provide a way for users to request that their data is deleted? | Yes: Settings → Reset save, or uninstall (data is local only) |
| Account creation | None |
| Ads | **No** in this version (the `AdService` is a stub). Update this form and the privacy policy before enabling AdMob: advertising ID, app interactions and diagnostics become "collected/shared". |
| In-app purchases | None in this version (`PurchaseService` stub). When billing ships, purchase history is handled by Google Play. |

## Loot boxes

Recruitment packs contain random coworker cards. The odds per card are shown in-game on the Recruit dialog (Freelancer 70 %, Full-Timer 22 %, Key Talent 7 %, The Boss's Nephew 1 %), as Google Play's policy for randomised items requires. They are defined in `src/content/balance.ts` (`dropRates`) and the UI reads them from there, so the published odds always match the code. Every card can also be headhunted directly with Insights (no randomness).

## Content rating (IARC questionnaire hints)

No violence, no gambling with real money, no user-generated content, no chat, no location. Random items purchasable with an in-game currency (Stock Options) → answer "yes" to "random items / loot boxes" once Stock Options can be bought with real money.

## Store listing checklist

- App name: SYNERGY! The Corporate Ladder
- Short description (80 chars): e.g. "Climb from Intern to CEO. Present your work. Get promoted. Synergise."
- Icon 512×512: `assets/play-store-icon-512.png`
- Feature graphic 1024×500: still to make
- Phone screenshots: at least 2 (take them from the emulator: `adb exec-out screencap -p > shot.png`)
- Privacy policy URL: host `public/privacy.html` (it is also bundled in the app at `/privacy.html`)
- Target audience: 13+ (satire of office life)
- Category: Games → Simulation (or Casual)
