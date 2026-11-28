import { RANKS } from '../content/ranks';
import type { DeptId } from '../content/departments';
import { okrTarget, type OkrConfig } from '../content/okrs';
import { t } from '../content/strings/i18n';
import { formatNumber, type Notation } from '../engine/format';
import { COWORKER_BY_ID, type CardEffect } from '../content/coworkers';
import { CV_BY_ID } from '../content/cvs';
import { scaledPct, cardScale } from '../engine/modifiers';

export const rankName = (rank: number) => t(`rank.${RANKS[Math.min(rank, RANKS.length - 1)].id}`);
export const rankShort = (rank: number) => t(`rankShort.${RANKS[Math.min(rank, RANKS.length - 1)].id}`);
export const deptName = (d: DeptId) => t(`dept.${d}.name`);
export const resName = (d: DeptId) => t(`dept.${d}.resource`);
export const genName = (d: DeptId, tier: number) => t(`gen.${d}.${tier}.name`);
export const genShort = (d: DeptId, tier: number) => t(`gen.${d}.${tier}.short`);
export const cardName = (id: string) => t(`card.${id}.name`);

/** "Junior" for an employee CV, "Communications Manager" for a manager CV. */
export function cvName(id: string): string {
  const cfg = CV_BY_ID[id];
  if (cfg.kind === 'manager') return t('cv.managerName', { dept: deptName(cfg.dept) });
  if (cfg.kind === 'vision') return t('cv.visionName', { dept: deptName(cfg.dept) });
  return genName(cfg.dept, cfg.tier!);
}

/** "BIZ PARTNERS" → "Biz Partners", "STAND-UPS" → "Stand-ups". */
const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s"])([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase());

export function okrTitle(okr: OkrConfig, notation: Notation): string {
  const n = okrTarget(okr.goal);
  const g = okr.goal;
  const extra: Record<string, string> =
    g.type === 'own'
      ? { verb: titleCase(t(`gen.${g.dept}.${g.tier - 1}.verb`)), name: titleCase(t(`gen.${g.dept}.${g.tier - 1}.plural`)) }
      : {};
  return t(`okr.${okr.titleKey.replace(/^okr\./, '')}`, { n: formatNumber(n, notation), ...extra });
}

export function okrRewardText(okr: OkrConfig): string {
  const parts = [t('okr.rewardInsights', { n: okr.reward.insights })];
  if (okr.reward.packs) parts.push(t(okr.reward.packs > 1 ? 'okr.rewardPacksPlural' : 'okr.rewardPacks', { n: okr.reward.packs }));
  if (okr.reward.stockOptions) parts.push(t('okr.rewardSO', { n: okr.reward.stockOptions }));
  return parts.join(' + ');
}

const targetName = (target: DeptId | 'all') => (target === 'all' ? '' : resName(target));

function pctText(pct: number) {
  const r = Math.round(pct);
  return { sign: r >= 0 ? '+' : '−', pct: Math.abs(r) };
}

/** Human readable effect line at a given card level. */
export function effectText(e: CardEffect, level: number): { text: string; negative: boolean } {
  switch (e.stat) {
    case 'prod':
    case 'speed':
    case 'vis':
    case 'cost': {
      const val = e.stat === 'cost' && e.pct < 0 ? e.pct * cardScale(level) : scaledPct(e.pct, level);
      const { sign, pct } = pctText(val);
      const key = e.target === 'all' ? `effect.${e.stat}All` : `effect.${e.stat}`;
      const negative = e.stat === 'cost' ? val > 0 : val < 0;
      return { text: t(key, { sign, pct, target: targetName(e.target) }), negative };
    }
    case 'offline':
      return { text: t('effect.offline', { pct: Math.round(scaledPct(e.pct, level)) }), negative: false };
    case 'offlineCap':
      return { text: t('effect.offlineCap', { h: +(e.hours * cardScale(level)).toFixed(1) }), negative: false };
    case 'morale': {
      if (e.pct > 0) return { text: t('effect.moraleFaster', { pct: e.pct }), negative: true };
      const v = Math.min(100, Math.abs(e.pct * cardScale(level)));
      return { text: v >= 100 ? t('effect.moraleNone') : t('effect.moraleSlower', { pct: Math.round(v) }), negative: false };
    }
    case 'eventReward':
      return { text: t('effect.eventReward', { pct: Math.round(scaledPct(e.pct, level)) }), negative: false };
    case 'autoCancelMeetings':
      return { text: t('effect.autoCancelMeetings'), negative: false };
    case 'cannotBench':
      return { text: t('effect.cannotBench'), negative: false };
    case 'automate':
      return {
        text: t('effect.automate', { dept: deptName(e.dept), x: e.speedMult, min: Math.round(e.minutes * cardScale(level)), h: e.cooldownHours }),
        negative: false,
      };
  }
}

export function cardEffects(id: string, level: number) {
  return COWORKER_BY_ID[id].effects.map((e) => effectText(e, Math.max(1, level)));
}
