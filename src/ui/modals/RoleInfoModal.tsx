import type { ReactNode } from 'react';
import { DEPT_ICONS, GEN_ICONS, Icon, InsightIcon, VisIcon } from '../../assets/icons';
import { BALANCE } from '../../content/balance';
import { cvId, MANAGER } from '../../content/cvs';
import { DEPARTMENTS, type DeptId } from '../../content/departments';
import { t } from '../../content/strings/i18n';
import { CRIT_MULT } from '../../content/advisors';
import { productionAdvisorMult, deptLuck } from '../../engine/advisors';
import { cvCardsNeeded, cvState, cvUpgradeInsights } from '../../engine/cvs';
import { formatInt, formatNumber } from '../../engine/format';
import {
  comboMaxFor,
  comboMult,
  cycleSec,
  hireResCost,
  hireVisCost,
  isAutomated,
  isTierRankOpen,
  isTierUnlocked,
  levelInsights,
  perCyclePayout,
  tierRatePerSec,
  tierUnlockCost,
  unitCost,
} from '../../engine/production';
import { getMods, useGame, useGameStore } from '../../store/gameStore';
import { Modal } from '../components/basics';
import { genName, genShort, resName } from '../helpers';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card-white" style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ font: '900 12px var(--font-body)', letterSpacing: '0.08em', color: 'var(--text-soft-dark, #6B7280)' }}>{title}</div>
      {children}
    </div>
  );
}

function Line({ label, value, icon }: { label: string; value: ReactNode; icon?: ReactNode }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, font: '800 14px var(--font-body)', color: 'var(--outline)' }}>
      <span>{label}</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontWeight: 900, textAlign: 'right' }}>
        {icon}
        {value}
      </span>
    </div>
  );
}

/** Everything about one role: what it makes, what it costs, its CV and its bonuses. */
export function RoleInfoModal({ dept, tier }: { dept: DeptId; tier: number }) {
  const close = useGameStore((s) => s.closeModal);
  const info = useGame((s) => {
    const n = s.settings.notation;
    const mods = getMods();
    const gen = s.depts[dept].gens[tier];
    const cv = cvState(s, cvId(dept, tier));
    const mgr = cvState(s, cvId(dept, MANAGER));
    const cost = unitCost(dept, tier, mods, s);
    const need = cvCardsNeeded(cv.level);
    const upgrade = cvUpgradeInsights(cv.level, cvId(dept, tier));
    const cyc = cycleSec(dept, tier, mods, s);
    return JSON.stringify({
      owned: formatInt(gen.owned, n),
      perCycle: formatNumber(perCyclePayout(s, dept, tier, mods), n),
      perSec: formatNumber(tierRatePerSec(s, dept, tier, mods), n),
      cycle: +cyc.toFixed(2),
      auto: isAutomated(s, dept, tier),
      unlocked: isTierUnlocked(s, dept, tier),
      rankOpen: isTierRankOpen(s, dept, tier),
      vis: formatNumber(hireVisCost(dept, tier), n),
      prev: tier > 0 ? formatNumber(cost.prev.ceil(), n) : '',
      res: formatNumber(hireResCost(tier), n),
      unlockCost: formatNumber(tierUnlockCost(tier), n),
      cvLevel: cv.level,
      cvCards: cv.cards,
      cvNeed: need,
      cvUpgrade: upgrade,
      cvMult: Math.pow(2, cv.level - 1),
      mgrLevel: mgr.level,
      mgrMult: Math.pow(2, mgr.level - 1),
      boosts: gen.boosts ?? 0,
      boostMult: +Math.pow(BALANCE.levelBoost, gen.boosts ?? 0).toFixed(2),
      advisor: productionAdvisorMult(s),
      luck: Math.round(deptLuck(s, dept) * 100),
      crit: CRIT_MULT,
      comboMax: comboMaxFor(s, dept, tier),
      combo: comboMult(s, dept, tier),
      insightsPerLevel: levelInsights(dept, tier),
      pending: gen.pendingInsights ?? 0,
    });
  });
  const i = JSON.parse(info);
  const cfg = DEPARTMENTS[dept].tiers[tier];
  const unit = tier === 0 ? resName(dept) : genShort(dept, tier - 1);
  const lowerIcon = tier > 0 ? <Icon spec={GEN_ICONS[DEPARTMENTS[dept].tiers[tier - 1].icon]} size={18} stroke={3} /> : null;

  return (
    <Modal
      title={genName(dept, tier)}
      onClose={close}
      headBg="var(--blue)"
      kicker={<div style={{ font: '900 12px var(--font-body)', letterSpacing: '0.08em' }}>{t('roleInfo.kicker', { dept: resName(dept).toUpperCase() })}</div>}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ width: 56, height: 56, borderRadius: 999, background: 'var(--blue)', border: '4px solid var(--outline)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon spec={GEN_ICONS[cfg.icon]} size={36} stroke={3.5} />
        </span>
        <span style={{ font: '800 14px/1.35 var(--font-body)' }}>{t(`gen.${dept}.${tier}.desc`)}</span>
      </div>

      <Section title={t('roleInfo.production')}>
        <Line label={t('roleInfo.owned')} value={i.owned} />
        <Line label={t('roleInfo.makes')} value={`${i.perCycle} ${unit}`} icon={tier === 0 ? <Icon spec={DEPT_ICONS[dept]} size={18} stroke={3} /> : lowerIcon} />
        <Line label={t('roleInfo.cycle')} value={`${i.cycle} s`} />
        <Line label={t('roleInfo.perSec')} value={i.perSec} />
        <Line label={t('roleInfo.mode')} value={i.auto ? t('roleInfo.automated') : t('roleInfo.manual')} />
      </Section>

      <Section title={t('roleInfo.cost')}>
        <Line label={t('roleInfo.vis')} value={i.vis} icon={<VisIcon size={18} />} />
        <Line label={resName(dept)} value={i.res} icon={<Icon spec={DEPT_ICONS[dept]} size={18} stroke={3} />} />
        {tier > 0 && <Line label={genShort(dept, tier - 1)} value={i.prev} icon={lowerIcon} />}
        {!i.rankOpen && <Line label={t('roleInfo.opensYear')} value={cfg.unlockYear} />}
        {i.rankOpen && !i.unlocked && tier > 0 && <Line label={t('roleInfo.unlockCost')} value={`${i.unlockCost} ${resName(dept)}`} />}
      </Section>

      <Section title={t('roleInfo.cv')}>
        <Line label={t('roleInfo.cvLevel')} value={t('coworkers.level', { n: i.cvLevel })} />
        <Line label={t('roleInfo.cvCards')} value={i.cvNeed === null ? t('cv.max') : `${i.cvCards} / ${i.cvNeed}`} />
        {i.cvUpgrade !== null && <Line label={t('roleInfo.cvUpgrade')} value={formatNumber(i.cvUpgrade)} icon={<InsightIcon size={16} />} />}
        <Line label={t('roleInfo.cvBonus')} value={`x${i.cvMult}`} />
      </Section>

      <Section title={t('roleInfo.bonuses')}>
        <Line label={t('roleInfo.manager', { n: i.mgrLevel })} value={`x${i.mgrMult}`} />
        <Line label={t('roleInfo.boosts', { n: i.boosts })} value={`x${i.boostMult}`} />
        <Line label={t('roleInfo.advisor')} value={`x${i.advisor}`} />
        <Line label={t('roleInfo.luck', { x: i.crit })} value={`${i.luck}%`} />
        <Line label={t('roleInfo.comboMax')} value={`x${i.comboMax}`} />
        {i.combo > 1 && <Line label={t('roleInfo.combo')} value={`x${i.combo.toFixed(1)}`} />}
      </Section>

      <Section title={t('roleInfo.insights')}>
        <Line label={t('roleInfo.perLevel')} value={`+${i.insightsPerLevel}`} icon={<InsightIcon size={16} />} />
        <Line label={t('roleInfo.waiting')} value={`+${i.pending}`} icon={<InsightIcon size={16} />} />
      </Section>
    </Modal>
  );
}
