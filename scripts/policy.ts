/**
 * The reference player used by `npm run sim` and `npm run gen-kpis`: a
 * sensible, attentive player (not a perfect optimiser).
 */
import { CVS } from '../src/content/cvs';
import { DEPT_IDS, TIER_COUNT } from '../src/content/departments';
import {
  advisorState,
  buyAdvisorCard,
  canBuyAdvisorCard,
  canUpgradeAdvisor,
  openShopFolder,
  upgradeAdvisor,
  activeOkrs,
  collectAllInsights,
  cvCardsNeeded,
  cvState,
  cvUpgradeInsights,
  droppableCvs,
  headhunt,
  headhuntCost,
  buy,
  bulkCost,
  canOpenPack,
  chooseEvent,
  computeMods,
  isTierUnlocked,
  maxAffordable,
  openPack,
  tapGenerator,
  unlockTier,
  upgradeCv,
  upgradeVision,
  type GameState,
} from '../src/engine';

let decisions = 0;

/** An open "Upgrade N CVs" KPI: headhunt the cards of the CV closest to its next level. */
function headhuntForKpi(s: GameState): void {
  const open = activeOkrs(s).some((o) => o.goal.type === 'genUpgrades' && !s.okrDone.includes(o.id));
  if (!open) return;
  let best: { id: string; missing: number } | null = null;
  for (const c of droppableCvs(s)) {
    const cv = cvState(s, c.id);
    const need = cvCardsNeeded(cv.level);
    const cost = cvUpgradeInsights(cv.level, c.id);
    if (need === null || cost === null) continue;
    const missing = Math.max(0, need - cv.cards);
    if (!best || missing < best.missing) best = { id: c.id, missing };
  }
  if (!best) return;
  for (let i = 0; i < best.missing && s.insights >= headhuntCost(best.id) + (cvUpgradeInsights(cvState(s, best.id).level, best.id) ?? 0); i++) headhunt(s, best.id);
}

/**
 * One decision (every ~3 s while playing, once after a break): answer events,
 * open packs, upgrade CVs, unlock roles, buy Vision, tap manual roles, then hire.
 * Higher roles are bought about once a minute keeping half of the role below
 * (it keeps producing); whatever VIS is left buys first roles.
 */
export function manage(s: GameState, manual: boolean, wallMs = 0): void {
  let mods = computeMods(s);
  // Free shop folders, then Advisor cards with the yearly Stock Options (production first).
  while (openShopFolder(s, wallMs));
  for (const id of ['production', 'vision', 'luck'] as const) {
    while (canUpgradeAdvisor(s, id)) upgradeAdvisor(s, id);
  }
  for (;;) {
    const ids = (['production', 'vision', 'luck'] as const).filter((id) => canBuyAdvisorCard(s, id));
    if (!ids.length) break;
    const pickId = ids.sort((a, b) => advisorState(s, a).level - advisorState(s, b).level)[0];
    buyAdvisorCard(s, pickId);
    while (canUpgradeAdvisor(s, pickId)) upgradeAdvisor(s, pickId);
  }
  if (s.event) chooseEvent(s, s.event.id === 'replyAllStorm' ? 'mute' : s.event.id === 'uselessMeeting' ? 'attend' : 'sprint', mods);
  collectAllInsights(s);
  while (canOpenPack(s)) openPack(s);
  headhuntForKpi(s);
  for (const c of CVS) while (upgradeCv(s, c.id));
  for (const d of DEPT_IDS) for (let t = 1; t < TIER_COUNT; t++) unlockTier(s, d, t);
  for (const d of DEPT_IDS) for (let i = 0; i < 50 && upgradeVision(s, d); i++);
  mods = computeMods(s);
  if (manual) for (const d of DEPT_IDS) for (let t = 0; t < TIER_COUNT; t++) tapGenerator(s, d, t, mods);
  decisions++;
  if (!manual || decisions % 20 === 0) {
    for (let t = TIER_COUNT - 1; t >= 1; t--) {
      for (const d of DEPT_IDS) {
        if (!isTierUnlocked(s, d, t)) continue;
        const lower = s.depts[d].gens[t - 1].owned;
        let n = maxAffordable(s, d, t, mods);
        while (n.gt(0) && bulkCost(s, d, t, n, mods).gt(lower.mul(0.5))) n = n.mul(0.7).floor();
        if (n.gt(0)) buy(s, d, t, n, mods);
      }
    }
  }
  const open = DEPT_IDS.filter((d) => isTierUnlocked(s, d, 0));
  open.forEach((d, i) => buy(s, d, 0, maxAffordable(s, d, 0, mods, 1 / (open.length - i)), mods));
}

/**
 * Target time of each year (hours, wall clock, playing 10 minutes every 2 hours):
 * ~3 months to year 200 (year 10 after ~1.5 days, year 100 after ~41 days).
 */
export function yearHours(year: number): number {
  if (year <= 10) return 0.0625 * Math.pow(year, 2.2);
  return 10 + ((year - 10) / 190) * 2.4;
}

export const SESSION_MIN = 10;
export const GAP_MIN = 120;
export const STEP_MS = 500;

/** Is the reference player in a session at this wall time? */
export const inSession = (wallMs: number) => wallMs % (GAP_MIN * 60_000) < SESSION_MIN * 60_000;
