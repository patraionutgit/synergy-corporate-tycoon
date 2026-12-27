# Google Play notes

App ID: `app.synergycorporatetycoon.game`. Privacy policy URL: https://patraionutgit.github.io/synergy-privacy/ (public repo `patraionutgit/synergy-privacy`, `index.html`). Source: `public/privacy.html`, also bundled in the app; when it changes, copy it to that repo too.

## Data safety form (this version)

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **No** |
| Account creation | None |
| Ads | **No** (`AdService` is a stub) |
| Advertising ID | **No** |
| In-app purchases | None (`PurchaseService` is a stub; the paid items are hidden) |

Before enabling AdMob, analytics or billing: update this form (approximate location, app interactions, crash logs, diagnostics, device IDs), the advertising ID declaration, the ads declaration and the privacy policy, and add the Google UMP consent message.

## Random items

CV folders and packs contain random CV cards. They are bought only with currencies earned in the game. The real odds for the player's current year are shown in the game (`cvDropRates`, from `CV_DROP_WEIGHTS` in `src/content/cvs.ts`). Every available CV can also be headhunted directly with Insights.

## Content rating (IARC)

Category: game. No violence, no gambling, no user-generated content, no chat, no location, no digital purchases. If Stock Options can later be bought with real money, declare purchases and random items.

## Target audience

13–15, 16–17, 18+ (not under 13).

## Store listing

- App name: Synergy: Corporate Tycoon
- Category: Games → Simulation
- Short description (80 characters at most): Climb from Intern to CEO in this office idle game. Then things get reptilian.
- Icon 512×512: `assets/play-store-icon-512.png`
- Feature graphic 1024×500: still to make
- Phone screenshots, at least 2: still to make

## Testing

Internal testing first, then closed testing. New personal accounts need at least 12 testers opted in for 14 days in a row before asking for production access.
