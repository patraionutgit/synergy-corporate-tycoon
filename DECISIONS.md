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
- Simulated results (seed 1234): first promotion after ~8 min of non-stop optimal tapping, which is 10–15 min for a real first-time player reading the tutorial. Manager after **~2.5 days** for "10 minutes of play every 2 hours", ~1 day for non-stop play.
- After Manager the ranks take several days each on purpose; job-hopping (Endorsements) is the intended accelerator from there.
- The sim exposed a design issue: the Executive Assistant presented every department, so resources needed for cross-department hires never accumulated. The assistant now keeps a reserve (5 units' worth) of any resource needed by a tier the player is about to buy. Manual presenting still uses the whole stock.
- Office events (one per 3–5 min of active play) gate the "Survive N office events" OKRs; that is intended, it rewards coming back.
