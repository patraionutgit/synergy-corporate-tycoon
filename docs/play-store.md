# Google Play notes

App ID: `app.synergycorporatetycoon.game`. Privacy policy URL: https://patraionutgit.github.io/synergy-privacy/ (public repo `patraionutgit/synergy-privacy`, `index.html`). Source: `public/privacy.html`, also bundled in the app; when it changes, copy it to that repo too.

## Data safety form (this version)

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **Yes** (AdMob and Firebase Analytics SDKs) |
| Data types, all both collected and shared | Approximate location; App interactions; Crash logs; Diagnostics; Device or other IDs |
| Purposes | Advertising or marketing; Analytics; Fraud prevention, security and compliance |
| Processed ephemerally / required | No / required (the user cannot turn collection off) |
| Encrypted in transit | Yes |
| Can users request deletion? | No (no accounts, we hold no data) |
| Account creation | None |
| Ads | **Yes** (AdMob banner and rewarded videos) |
| Advertising ID | **Yes**: advertising or marketing, analytics, fraud prevention |
| In-app purchases | None (`PurchaseService` is a stub; the paid items are hidden) |

Before enabling billing: update this form and the privacy policy.

## AdMob

- `ads.config.json` holds the real IDs: `androidAppId` (ca-app-pub-…~…), `bannerId` and `rewardedId` (ca-app-pub-…/…). They are not secret: they ship inside the app.
- Only `npm run android:release` uses real ads, and it stops while an ID is missing. Every other build shows Google's test ads. Never tap your own real ads.
- AdMob → Privacy & messaging: publish a European regulations (GDPR) message for this app. Without it, release builds show no ads.
- Order for the first version with ads: publish the new privacy policy, update Ads, Advertising ID, Data safety and the description in Play Console, then upload the bundle.

## Analytics

- Firebase project `synergy-corporate-tycoon`, `android/app/google-services.json`. Set up with `docs/firebase-prompt.md`; events and parameters are in `src/services/analytics.ts` and must keep the same names.
- Only release builds send data. To check events in a test build: `SYNERGY_ANALYTICS=1 npm run android`, then `adb shell setprop log.tag.FA-SVC VERBOSE` and read logcat.
- In the EEA, UK and Switzerland it stays off unless the player accepts purposes 1 and 9 in the consent message, so real player numbers are higher than the reports show.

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
- Feature graphic 1024×500: `store/feature-graphic-1024x500.png`
- Phone screenshots 1080×1920: `store/screenshot-1-office.png` to `store/screenshot-5-reptilian.png`
- Images are made by `npm run store` from real game screens in `store/raw` (1080 px wide). Replace those screens when the UI changes.
- Contact email: patraionut16@gmail.com

### Full description (4,000 characters at most)

```
Welcome to MegaCorp Global Solutions Group! You start as an Intern with a coffee machine. You leave as CEO. Then you find out who really runs the board.

Synergy: Corporate Tycoon is an idle game about office life. Hire people who hire people, drown the company in emails, reports, slides and meetings, and climb the ladder one yearly review at a time.

HIRE EVERYONE
• 5 departments: Kitchen, Communications, Controlling, Strategy and Meetings
• 22 roles in each, from Interns to things HR would rather not discuss
• Each role produces the one below it, so the numbers get silly fast

MEET YOUR KPIs
• Every year brings new goals. Finish them, pass your review and get promoted
• Each finished KPI gives you a folder with CVs and other rewards

BUILD YOUR TEAM
• Collect and level up 130 CVs
• Managers boost whole departments, luck and critical strikes
• Complete collections for permanent bonuses

GET NOTICED
• Turn work into Visibility, the only currency that matters
• Grow your personal brand and run campaigns
• Catch the bonus emails before they fly away

CLIMB, THEN CLIMB AGAIN
• 200 years of career and 24 ranks
• Your profile picture dresses up as you get promoted
• After CEO, the Reptilian ranks begin

PLAY YOUR WAY
• The office keeps working while you are away
• Tap to speed things up, or let your teams do it
• Optional video ads for extra bonuses, and no in-app purchases
• Plays offline, no account needed

Disclaimer: no productivity was harmed in the making of this game.
```

## Testing

Internal testing first, then closed testing. New personal accounts need at least 12 testers opted in for 14 days in a row before asking for production access.
