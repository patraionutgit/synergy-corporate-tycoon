# Decisions

Places where the brief was ambiguous or conflicted with itself, and what was chosen.

## Ranks and unlocks
- The brief lists unlocks as "rank 3 / rank 4 (Associate) / rank 6", which does not match the 12-title ladder with any indexing. The mockups win: **Controlling opens at Junior Associate**, **Strategy at Associate** ("Get promoted to Associate to unlock slide decks…"), **Meetings at Manager** (6th title, 1-based).
- Tier 5 units unlock by rank: Coffee Machine at Manager ("Unlocks at rank: Manager. Maybe."), Director at Senior Manager, Offshore SSC at Director, Transformation Office at VP, Board Retreat at SVP.
- The segmented bar next to the rank (e.g. `7/12`) shows **OKRs claimed in the current rank**, as in mockup 04 ("7 / 12" on the OKR screen).

## Economy
- Cross-department costs follow the mockups rather than "from tier 3 up": tier 4 always has one; tier 3 has one in Controlling, Strategy and Meetings (Business Partner = VIS + Emails, as shown), not in Kitchen/Comms where the mockups show VIS only.
- Generators never get pricier per unit. `startOwned` gives 1 Intern and 1 Junior plus 20 VIS after every reset so the loop starts immediately.
- `rankMultiplier = 2.5^rank` multiplies Visibility from presenting.
- The **Insights level badge** on generator rows is an Insights-bought upgrade level (+10 % output per level, cost grows ×1.08 per level). The blue card button on each row buys it. Levels are kept across promotions and job-hops.
- **Executive Assistant** unlocks at Junior Associate: auto-presents every 10 s per department, ×0.85 per further rank, min 3 s. Can be switched off in Settings.

## Coworkers
- All owned cards are active by default; a card can be **benched** from its detail sheet. That is what makes trade-off cards a deck-building choice. The Boss's Nephew cannot be benched ("cannot be fired").
- Positive effects scale with level (`+25 %` of the base effect per level); debuffs stay fixed. Discounts are capped at 75 % in total.
- Python Intern: "Put to work" automates Controlling (auto-present every cooldown, ×2 speed) for 15 min (scales with level), then leaves for a competitor for 6 h.
- Pack odds are fixed and published (70/22/7/1). "Luck" cards boost office-event rewards and offline earnings, never pack odds, so the published odds are always true.
- Card level-up needs dupes (`base[rarity] × 2^(level-1)`) plus a small Insights fee. Headhunt costs 40/120/350/1200 Insights by rarity.
- The rarest tier has two cards: The Boss's Nephew and The CEO's Dog (a dog, so nobody is stereotyped).

## Job-hopping
- Job-hopping resets rank, departments, VIS and per-rank OKRs. It **keeps** coworkers, Insights, Stock Options and generator upgrade levels (the brief says "everything", but deleting purchased/collected progress would feel like a punishment and conflicts with "no pay-walls").
- Endorsements = `3 × (highest rank − Team Lead) + 2 × max(0, log10(career VIS) − 10)`, floored.

## Offline / morale
- Offline progress is solved analytically: each tier's owned count is a polynomial in time fed by the tier above, so a whole chain over 8 h costs a few hundred Decimal operations. With the Executive Assistant active, the time away is split into assistant-interval chunks (max 400) and each chunk ends with a presentation.
- Morale drains 1 %/min while the app is in the foreground (not only while tapping; simpler and impossible to game).
- Event buffs end when you leave; the Coffee Break boost keeps counting for its remaining time.

## Saves
- Save format version 2. Version 1 is the pre-release layout and exists so the migration path is tested from day one.

## Balancing (from `npm run sim`)
- OKR targets are written per rank in `okrs.ts` and multiplied by `AMOUNT_SCALE` / `COUNT_SCALE` (per rank) so the whole curve can be tuned with two arrays.
- (Superseded by the economy rework below.)
- After Manager the ranks take several days each on purpose; job-hopping (Endorsements) is the intended accelerator from there.
- (The Executive Assistant reserve that used to be described here no longer exists; presenting was removed in the economy rework below.)
- Office events (one per 3–5 min of active play) gate the "Survive N office events" OKRs; that is intended, it rewards coming back.

## Economy rework (requested after the MVP)
- **No more presenting.** Tier 1 of every department pays Visibility automatically each cycle (`visPerUnit` per department in `departments.ts`). Coffee, Emails, Reports, Slides and Meeting Hours remain as counters: the big number in the department bar and the "Send N emails" style OKRs. The Executive Assistant and the PRESENT button are gone.
- **Only tier 1 costs VIS.** Every higher tier is paid only with units of the tier below, no VIS: `prevTierCost = [0, 10, 15, 20, 30]` (Senior = 10 Juniors, Team Lead = 15 Seniors, Manager = 20 Team Leads, Director = 30 Managers). Cross-department costs were removed.
- **Prices grow per unit bought** (`costGrowth`: +7 % for tier 1's VIS price, +2–3 % for the unit prices of tiers 2–5, because steeper growth compounds down the chain: at +9 %, 3 Managers needed ~19 million Seniors). Units created by the tier above are free and do not raise the price. Without this, automatic income on flat prices grows exponentially and no OKR target can hold the curve (the sim showed ×10,000 targets costing only minutes). This replaces the old diminishing returns of presenting (VIS = stock^0.6).
- **Tapping** a generator's icon skips 1 s of its current cycle (`tapSkipSec`). "Present N times" OKRs became "Hurry the team along N times" (taps); "one presentation worth X" became "Reach X VIS per second".
- **OKR letters.** Completing an active OKR pops up a letter; opening it claims the OKR and pulls out coworker CVs (1 card, or 1 + a full pack of 3 for OKRs that used to reward a pack) plus the Insights / Stock Options. Letters queue one at a time.
- **Python Intern** can no longer automate presenting, so "Start overtime" now triples Controlling's speed for 15 min, then the card leaves for a competitor for 6 h.
- **Backup** = export/import of progress as a `.json` file (Settings → Backup). On Android the file goes to the share sheet (Drive, Files, email…); import uses the system file picker and asks before replacing progress.
- **Hidden debug cheat:** hold the profile picture for 0.6 s → +1M VIS, then VIS keeps flowing at a rate that ramps from 1M/s to 10M/s over 10 s. Only compiled into builds with `VITE_DEBUG_TOOLS=1` (`npm run dev` via `.env.development`, `npm run android`); `npm run android:release` strips it.
- Save format v3: a v2 save's leftover department stock is converted once into VIS (10 % of the units), presents become taps.
- Rebalanced with `npm run sim`: first promotion ~9 min of active play; Manager after ~2 days 4 h with 10-minute sessions every 2 hours (~2 days 8 h non-stop).

## Vision and CV cards (second rework)
- **VIS is earned per second**, starting at `visBasePerSec = 1`. Tier 1 no longer pays VIS; it adds work (Coffee, Emails…) to the department's **stock**, shown in the selected department tab. VIS/sec is shown under the VIS total.
- **Vision tab** (before the CVs tab): one row per category. Upgrading spends that category's stock: 100, 1K, 100K, 1M, 100M, 1B, 100B, 1T, 100T, 1aa, 100aa… (`visionCost`). Level L of a category adds 2^(L-1) VIS/sec (1, 2, 4, 8…). VIS/sec is multiplied by the rank multiplier and doubled by the Coffee Break. Vision levels reset on promotion (like departments).
- **CV cards replace coworker cards.** Grey employee CV per generator (25), blue manager CV per department (5). Employee CV level L: that generator produces ×2^(L-1) of the thing below it (Interns → Coffee, Seniors → Juniors). Manager CV level L: every generator of the department ×2^(L-1). Levels need 2, 4, 10, 25, 50, 100, 250, 500, 1000 cards (spent); max level 10. CVs are kept across promotions and job-hops.
- CV sources: OKR letters (3 CVs, +5 for OKRs that reward a pack) and CV packs (5 CVs). Published odds per card: employee 85 %, manager 15 %; only CVs of unlocked departments and hireable tiers drop. Headhunt: 30 Insights (employee) / 150 (manager) for one specific CV.
- The Insights generator upgrades are gone; the level badge on each generator is now its CV level, and the blue button opens its CV. "Invest Insights N times" OKRs became "Upgrade N CVs". Insights are now spent on headhunting.
- **Coworker bonuses are parked**, not deleted: content, engine and save data stay, `COWORKERS_ENABLED = false` in `engine/modifiers.ts` switches their effects off until they get a new role. Tests still cover their engine with the flag forced on.
- Save format v4: departments get a work stock and Vision level, Insights upgrade levels are dropped, CVs start empty.
- VIS goals (earn/rate) got their own scale knob (`VIS_SCALE` in `okrs.ts`) because VIS now grows much slower than work.
- The sim's player converts higher tiers about once a minute and keeps half of the lower tier: buying Seniors spends Juniors that would otherwise keep producing, so converting everything every few seconds starves production (a real trap for players too).
- Rebalanced: first promotion ~13 min of active play; Manager after ~1 day (10-minute sessions every 2 h) to ~2 days 8 h (non-stop).

## Years, department unlocks and CV drops (third rework)
- **Years in the corporation**: the number next to the rank title. Starts at 1 and grows by 1 with every reset (promotion or job-hop); job-hopping does not lower it. Save format v5 derives it for old saves as 1 + promotions + job-hops.
- **Departments open by production during a year**, not by rank: Communications after 5M Coffee, Controlling after 1B Emails, Strategy after 1T Reports, Meetings after 1aa Slides (`unlock` in `departments.ts`). The counters are per year, so every promotion starts with the Kitchen only. If a department opens while you are away, it starts working from the moment its amount is reached. Tier 5 units stay locked behind ranks.
- **CV drops depend on the year** (`CV_UNLOCK_YEAR` in `content/cvs.ts`): year 1 Intern + Intern Coordinator, year 2 adds the Kitchen manager, year 4 the new gold **Vision manager CV** of the Kitchen (×2 that category's Vision per level). The rest of the table is a first draft. Headhunting follows the same table. Drop weights employee 80 / manager 13 / Vision manager 7; kinds with nothing to find yet are left out and the rest rescaled, and the game shows those real odds.
- **Objectives**: only three types are used: collect N of a role, produce N of a department's work this year, upgrade N CVs. Each objective shows an icon of what to collect. Every rank lists 2 more objectives than the promotion needs, so three are always open to choose from; the counter (e.g. 5/6) counts towards the required number.
- **Envelope reward screen**: letters and CV packs open full screen: a sealed envelope wiggles until you open it, then Insights, Stock Options and CVs pop out one by one into a "Reward summary" with each CV's progress towards its next level.
- Rebalanced with `npm run sim` (the sim player is faster than a person): first promotion ~9 min, Team Lead ~1 h 20 min active, Manager ~10 h active (~15 h with 10-minute sessions every 2 h), Senior Manager ~2 days. Strategy (1T Reports) is the big wall at Team Lead.

## KPIs, folders and Insights (fourth rework)
- OKRs are called **KPIs** in the game (code still says `okr`).
- **KPIs per year** by years in the corporation (`KPI_STEPS` in `content/folders.ts`): 6 (1 gold folder) until year 9, 8 (2 gold) from year 10, 12 (3) from 25, 14 (4) from 50, 16 (5) from 75. Capped by the rank's list minus the 2 spares; the CEO list (16) covers up to 14, so years 75+ need a longer list later.
- **At CEO the review starts a new year** instead of a promotion (you stay CEO, years and folders keep growing).
- **Folders**: a met KPI turns its tile into a folder (normal or gold), decided the moment it is met; nothing opens by itself, you tap it. Exactly the year's number of gold folders appear at random among its required KPIs. Normal: 3 CVs + 50–75 Insights; gold: 8 CVs + 100–150 Insights; Insights ×1.5 every 5 years after year 8. Folders no longer give Stock Options; CV packs (Stock Options) give CVs only.
- **CV upgrades cost Insights**: 50, 100, 200, 500, 800, 1000, 2000, 4000, 8000, 20000. Ten prices mean ten upgrades, so the max level is now 11 (the last one needs 2000 cards).
- The hire button always reads "HIRE x1 INTERN": grey while you cannot pay, green when you can (no more "18 VIS NEEDED").
- The reward screen uses the blue theme and centres every row.

## Manual work, buy steps, owned bar, CV characters
- **Nothing works by itself at first**: a generator without a CV waits for a tap, runs one cycle and stops (it shows "TAP!" and pulses). The **first CV card of a job automates it** for good (also counts once that CV is levelled). Tapping a running generator still skips 1 s. Only automated generators produce while you are away. The sim taps every team each decision.
- **Buy steps**: x1, x10, x100, 1%, 10%, MAX. 1% / 10% spend that share of what the tier is paid with (VIS for tier 1, the tier below otherwise), at least one unit.
- **Owned bar** works in powers of ten and keeps the highest band reached this year: at 1300 it shows 3 % of 1000–10,000; spending below 1000 shows it empty.
- **Folder opening**: tapping anywhere reveals the rewards one by one; "OPEN IT" shows them all at once.
- **CV cards** show an invented character (one per CV, built from portrait parts: interns wear headsets, managers glasses, Vision managers sunglasses), the job icon in the corner and, next to the name, the icon of what the CV boosts.
- Rebalanced check: first promotion ~10 min; Manager ~15 h active, ~2.8 days with 10-minute sessions every 2 h (manual roles do not work offline).
- **Employee CV levels make a job faster**: each level halves the cycle, rounded up to whole seconds and never below 1 s; what the rounding loses goes into a bigger amount per cycle, so the rate still doubles exactly (Coordinators: 1 per 3 s → 1.33 per 2 s → 1.33 per 1 s → 2.67 per 1 s → 5.33 per 1 s). At 1 s an automated job's bar is drawn always full. Manager CVs still double the amount for the whole department.

## Locked roles, 1 VIS per hire, CV directory
- **Roles above the first start locked every year**: the row says "UNLOCK COORDINATOR" and "Save 500 coffee to unlock". Unlocking spends that saved work (`tierUnlockCost` = 500 / 50K / 5M / 500M work units of the department, per tier) and lasts for the year. Roles unlock in order. Save v7 keeps every role an old save already had.
- **Every hire costs 1 VIS**, whatever the role (`hireVis`); higher roles also cost units of the role below (Coordinator = 1 VIS + 10 Interns). The 1 VIS never grows. The lower-unit part keeps its gentle growth (+2–3 % per unit bought): with fully flat prices the chain grows exponentially and the sim overflowed to infinity after ~3 hours.
- **CV directory** lists all 35 CVs: FOUND (you have had at least one card) and NOT FOUND (a "?" card showing the year it starts dropping, or "CAN DROP NOW").
- Pace after this change (sim): first promotion ~5 min (a real player, tapping by hand at first, is slower), Team Lead ~40 min, Manager ~6 h active / ~13 h in sessions, Senior Manager ~2.8 days.
- **Gold folders guarantee at least 1 Manager or Vision Manager CV** once one can drop in your year (from year 2; in year 1 only Intern and Coordinator CVs exist). Shown next to the odds.
- **Insights for role levels**: every new power of ten a role reaches this year (10, 100, 1000...) pays (department index + 1) × (tier + 1) Insights: Interns 1, Coordinators 2, Programs 3...; Juniors 2, Seniors 4...; Analysts 3, 6, 9... A jump over several levels pays each one; spending units and climbing back does not pay again. A toast says "100 INTERNS! +1 Insights".
- **Cost bubble**: tapping a hire or unlock button you cannot afford shows what it needs over the button (units of the role below, VIS, or saved work for an unlock), red where you are short, green where you have enough.

## 12 roles per department, 100 years (fifth rework)
- **12 roles in every department** (60 in total, each with its own icon). The first 5 stayed where they were; 7 new ones were added on top (Kitchen: Facilities Manager … Global Caffeine Conglomerate; Communications: VP of Communications … The Cloud; Controlling: Audit Committee … The Algorithm; Strategy: Thought Leader … Synergy Singularity; Meetings: Town Hall … The Eternal Meeting). Per-tier numbers (cycle, price in lower units, unlock work) were extended to 12 in `balance.ts`.
- **Higher roles come with the years** (`tierUnlockYear`): roles 1–4 any year, role 5 from year 3, 6 from 6, 7 from 10, 8 from 16, 9 from 24, 10 from 35, 11 from 50, 12 from 70, and each still needs its saved work.
- **Rank titles are spread over 100 years** (`rankStartYear`): Intern years 1–2, Junior Associate 3–5, Associate 6–9, Senior Associate 10–14, Team Lead 15–20, Manager 21–27, Senior Manager 28–35, Director 36–44, VP 45–55, SVP 56–69, C-Level 70–84, CEO from 85. Every year is still a reset with its KPIs; the promotion rewards come only when the title changes. VIS gets ×1.15 per year in the corporation (replaces ×2.5 per rank). Job-hopping now starts you over at year 1.
- **KPIs for years 1–100 are generated** (`npm run gen-kpis` writes `kpis.generated.ts`): the reference player in `scripts/policy.ts` plays each year for its target time (`yearHours`: minutes in year 1, ~20 h per year in the middle, ~34 h near year 100, playing 10 minutes every 2 hours) and the targets are what it had reached when each KPI would be met (stretched ×1.2, because a player only needs the easiest of the list). CV upgrade KPIs stay small (1–3); the reference player headhunts cards to finish them.
- **CV drop years** for 70 CVs follow a formula (department start year: Kitchen 1, Communications 3, Controlling 6, Strategy 10, Meetings 15; managers +1, Vision managers +3; higher roles after their unlock year), keeping the year 1 / 2 / 4 Kitchen rules.
- Result (`npm run sim`, real KPIs and folders): year 10 after ~1 day 20 h, year 50 after ~30 days, **year 100 after ~88 days**. Role 12 is a late goal that the reference player has not reached by year 100.
- Save v8: 12 roles for old saves, title recalculated from the year, the current year's KPIs start over (KPI ids are per year now).
- **Role-level Insights wait on the role**: the badge above a role's icon (it used to show the CV level) shows the Insights earned by reaching 10, 100, 1000... and a tap collects them. Anything left uncollected is paid when the year ends.
- **Only discovered roles plus the next one are shown** in the office. The highest role ever unlocked per department is remembered (`discovered`, save v9), so roles from earlier years stay listed (locked again) in later years. A row whose unlock you can afford is drawn at full brightness and its button glows.

## Advisors, luck, shop folders, Stock Options (sixth rework)
- **Stock Options every year**: each review pays 10 + half the year (year 1: 10, year 50: 35). They are the main premium currency.
- **Advisors** (`content/advisors.ts`), bought one card at a time for 20 Stock Options in the shop (or found in red folders). The first card hires the Advisor (level 1); levels need 2, 4, 10, 20, 40 more cards (max 6). Vision Advisor: all VIS/s ×2 … ×64. Production Advisor: every role ×2 … ×64. Luck Advisor: 5, 10, 15, 20, 25, 30 % luck (the user listed five values for six levels; level 6 got 30 %).
- **Luck**: each finished cycle has that chance to pay double (the floater shows "x2!"). Offline it counts as the average (×(1 + luck)). Capped at 90 %.
- **Luck Manager CVs** (green, a clover), one per department, from year 5 (Kitchen), 15, 25, 35, 45. Luck per CV level: 0, 5, 7.5, 10, 13, 16, 20 %, then +4 % per level up to level 11. They count as special CVs for gold folders.
- **Free shop folders** replace the daily gift: one every 3 hours, at most 2 stored. Every 5th is gold, every 50th red (a random Advisor card + the contents of 3 gold folders). The shop tab shows the count or the time to the next one.
- **Insight packs** replace "Pocket of Stock Options": Briefing 10 SO → 200 Insights, Strategy Retreat 40 SO → 1000, both ×1.06 per year in the corporation.
- **Unlocking a role gives its first unit**, and every role makes at least 1 unit of the role below per cycle (tiers 4–12 used to make 0.5).
- **Every CV has a résumé-style joke** (`cvQuote` in the strings), shown in the CV window.
- KPIs regenerated with all of this; the generator now asks for half of what the reference player reached (×0.6 for unit counts) and stretches each year ×1.3, so luck in late years cannot block a year. Sim: year 50 after ~35 days, year 100 after ~104 days.
- **Free folder notice**: a bouncing "FREE FOLDER!" callout sits above the shop tab while a folder is ready. **Level-up animation** on CV and Advisor upgrades: the card jumps and flashes, golden rays spin behind it, sparks fly out and "LEVEL N!" pops up (`LevelUpBurst`).
- **Reward summary**: tapping a CV opens its CV window on top (upgrade right there); closing it returns to the summary. **The KPI tab was removed** from the bottom bar; the KPI screen opens from the KPI bar at the top.
- **KPI pop-up**: tapping a KPI that is not done opens a pop-up with the KPI, its progress, the two folders it can pay (normal / gold, with CVs and Insights) and how many gold folders are still hidden this year; GET TO WORK closes it.

## Advisor card price, department badge, CV year text (2026-11-29)
- Each Advisor card bought with Stock Options makes that Advisor's next card cost ×1.5 (20, 30, 45, 68...), tracked per Advisor in `bought`. Cards from red folders don't raise the price. Saves made before this count from 0.
- That slows Advisors a lot, so KPIs were regenerated (STRETCH stays 1.3): about 117 days to year 100, approved by the user.
- The department tab badge now shows only the Insights waiting to be collected (+N), hidden when there are none.
- A CV that can't drop yet says "Can be found in N years", counted from the current year.

## Feedback round: controls, folders, managers, x1.1 boosts, 80 % UI (2026-11-30)
- Hire button: holding it hires the chosen amount again every 0.4 s. Buttons on the office rows act on touch-down (`usePress`), so several fingers can press different rows, or tap and hire, at the same time.
- "Welcome back" only after 5 minutes away (`offlineMinSec` 300).
- A met KPI tile is green.
- Manager (blue) CV upgrades cost 100, 500, 1000, 2500, 6000 Insights. The user listed 5 values; levels beyond that continue at about ×2.5 (15k, 35k, 80k, 200k, 500k). Ask the user if those should change.
- Every department starts with its first role hired, so a new department works the moment it opens.
- After a folder's contents are all shown, CONTINUE is greyed for 1 s (was 2 s, too long). The Android back button no longer closes folder or pack reveals.
- Manager feedback on the yearly review: 50 strengths and 49 areas to grow, picked by year, so the pair is different every year.
- Each time a role's owned bar fills (new power of ten, the moment it pays Insights), that role produces ×1.1 more this year (`gen.boosts`). Every payout is rounded up to whole units (84 × 1.1 pays 93). KPIs were NOT regenerated for this, as the user asked; they will rebalance once the game is finished. Offline progress keeps the rates you left with; boosts earned while away apply when you come back.
- The whole UI is drawn at 80 % (`zoom: 0.8` on #root; main.tsx stretches the root back to full height on WebViews that shrink it).
- The department bar and the KPI tiles stay at their old size (`zoom: 1.25` inside the 80 % UI).
- The VIS pill has a yellow bar that fills every second behind the numbers; the numbers are white so they stay readable.
- Reward summary: CV cards are as tall as the Insights tile; the "xN" count sits in the top-right corner, not across the face.

## Coffee Break cap (2026-11-30)

- Coffee Break ads (x2 for 4 h each) stack to at most 12 h. An ad can be watched once less than 10 h are left and tops up to 12 h (8:03 left adds 3:57); the button shows what it adds. Above 10 h it is grey and says when the next ad is possible.

## Perfect attendance, CV collections, reminders (2026-11-30)
- Perfect attendance: one reward per local calendar day, for days in a row. The week is: 100 Insights, folder, 10 Stock Options, 250 Insights, folder, 20 Stock Options, GOLD folder (Insights grow with years like folders). Missing a day goes back to day 1. The window opens by itself once a day when nothing else is on screen (after the welcome back screen), and from a row at the top of the shop. The shop tab badge counts it and shows "CLOCK IN!".
- CV collections: CVs found per department (15 each) give that department a permanent production bonus: 5 found +5 %, 10 found +10 %, all 15 +25 %. Shown above each department in the CV directory's Found group. Tests switch the bonus off (tests/setup.ts) except its own test. KPIs were not regenerated for this.
- Local notifications (@capacitor/local-notifications 6): scheduled when the app goes to the background and cleared when it comes back: free shop folder ready, Coffee Break ad possible again (below 10 h), Coffee Break over, and the attendance reminder at 9:00 (today if not clocked in yet, otherwise tomorrow). Permission is asked at start; a Settings toggle turns reminders off. "KPI almost done" was left out: progress while away depends on the offline simulation and would be guesswork.
- Save version 11 (attendance + notifications setting).

## Buy menu, tab re-tap, NEW CVs, tap combo, yearly quests, new-year CVs (2026-11-30)
- Buy amount: the button opens a menu that slides out to its left with 1, 10, 100, 1%, 10%, MAX.
- Tapping the tab you are already on goes back to the office.
- A CV found for the first time has a "NEW!" tag on the reward summary.
- The first 3 cards of each employee CV drop 3× more often within the employee odds (the odds shown per kind do not change).
- Tap combo: taps on the same role less than 1 s apart add x0.2, up to x5; a pause over 1 s ends it. A role whose cycle is above 1 s gets its cycle divided by the combo (24 s → 4.8 s at x5); a role already at the 1 s cycle gets the combo as output.
- Yearly quest: every year has one, rotating by year (year % 3): open folders (1 below year 20, 2 below 40, ... 5 from 80), upgrade CVs (2 below year 30, 3 below 50, 4 below 80, then 5), collect Insights (150 × folder Insight scale). It replaces the year's first generated CV-upgrade KPI (same id), or the third KPI in years without one, so KPI counts and ids stay the same. Extra generated CV-upgrade KPIs stay. Folders opened and Insights collected are counted per year (KPI, shop and attendance folders; role levels, folders, attendance).
- After a promotion, the CVs that start dropping in the new year pop out one by one on a full-screen reveal.
- KPIs were not regenerated for these changes.

## 1.0.3: VIS cost per role, department tab names, combo x3 (2026-11-30)
- Hiring costs VIS by role and department (hireVisCost = role place + department place): Kitchen Intern 1, Coordinator 2, ...; Emails Junior 2, Senior 3, ...; Controlling starts at 3, Strategy at 4, Meetings at 5. It never grows with buying. This makes Vision matter more and slows hiring; KPIs were not regenerated.
- Department tabs show their name (COFFEE, EMAILS, CONTROLLING, STRATEGY, MEETINGS), always under the icon (1.0.4: also on the open tab).
- Tap combo capped at x3.

## 1.1.0: quests from when they appear, work-stock hiring cost, 4 payouts a second, accept promotion (2026-11-30)
- Quest KPIs (CV upgrades, Insights, folders) count only from the moment they appear in the active slots (`okrBase` holds the stat then). Insights from the folder whose claim made the quest appear do not count. They can't be met while not yet active.
- Hiring also costs the department's work stock: 2 × 50^tier per unit (Intern 2 Coffee, Coordinator 100, Program 5,000, Partnership 250K, ... the 12th role about 1e19), flat per unit. Tests switch it off in tests/setup.ts except its own test.
- Automated roles at the 1 s cycle (by CV levels; a tap combo does not count) pay a quarter of their cycle 4 times a second.
- Review: meeting the required KPIs no longer opens the review. The rank bar shows ACCEPT PROMOTION; the KPIs still open then (usually 2) stay to be finished and paid, but no new KPIs come until you promote (`reviewSlots`). When none are left, the KPI strip shows the review button too.
- KPIs were not regenerated for these changes.

## 1.1.1: role info (2026-11-30)
- Each office row has an "i" button above its CV button. It opens the role info: production (owned, per cycle, cycle, per second, manual or automated), the cost of one more (VIS, work stock, lower role; year or saved work to unlock), its CV (level, cards, next upgrade Insights, bonus), bonuses (manager CV, filled bars x1.1, Production Advisor, luck, live combo) and Insights (per filled bar, waiting).

## 1.1.2: luck is a critical strike x3 (2026-11-30)
- Luck (Luck Advisor + Luck Manager CVs) is the chance of a critical strike: that payout is x3 (was x2). Offline uses the average (1 + 2 x luck). Every critical strike shows on its own row as red "CRIT x3! +N" with a green glow, also for roles above the first.
- The role info "i" sits in a blue chunky button like the CV button below it.

## 1.2.0: more KPIs, mixed departments, KPIs recalibrated (2026-11-30)
- KPIs per year: 9 (1 gold) until year 9, 12 (2 gold) from 10, 16 (3) from 25, 20 (4) from 50, 24 (5) from 75 (about 50 % more than before).
- The generator spreads KPIs over the open departments: each one goes to the department used least so far that year (newest first on a tie), so a year mixes Coffee, Emails, Controlling... instead of only the newest department.
- Recalibration: with the new boosts (x1.1 per filled bar, collections, x3 crits, faster first cards) the old KPIs let the reference player reach year 100 in about 17 days. Real players snowball: a year met early means more folders and CVs per hour. KPI targets now ask for 90 % of what the reference player reached (was 60 % / 50 %), and the reference player plays longer than the planned year before targets are read, more so late in the game (x1.9 up to year 50, x4 from 51, x6 from 71, x10 from 81, x12 from 91). `npm run sim` (idle, seed 1234): year 10 at 2.5 days, 30 at 22, 50 at 33, 70 at 60, 90 at 73, 100 at about 79 days, close to the planned curve. Env vars KPI_OWN, KPI_PRODUCE, KPI_STRETCH_STEPS let it be retuned.

## 1.2.1: KPI recalibration toward 117 days (2026-11-30)
- Stretch steps x2.2 up to year 50, x4.45 from 51, x6.6 from 71, x10.9 from 81, x13.2 from 91. Sim: year 10 at 3 days, 30 at 18, 50 at 38, 70 at 62, 90 at 78, 100 at about 82 days. Very non-linear (x2.5/5.5/8/13/16 gave 187 days), so the user stopped the tuning here.
