import { memo, useEffect, useRef } from 'react';
import { BALANCE } from '../../content/balance';
import { DEPARTMENTS, type DeptId } from '../../content/departments';
import { CardsIcon, GEN_ICONS, Icon, UpgradeCardIcon } from '../../assets/icons';
import { cvId } from '../../content/cvs';
import { canUpgradeCv, cvCardsNeeded, cvState } from '../../engine/cvs';
import { t } from '../../content/strings/i18n';
import { D, dmin } from '../../engine/decimal';
import { formatInt, formatNumber } from '../../engine/format';
import { bulkCost, cycleSec, isTierUnlocked, maxAffordable, tierRatePerSec } from '../../engine/production';
import { getMods, useGame, useGameStore } from '../../store/gameStore';
import { genShort, rankShort } from '../helpers';
import type { GameState } from '../../engine/types';

/** Progress bar driven by rAF straight from the engine state (no React re-render per frame). */
function CycleBar({ dept, tier }: { dept: DeptId; tier: number }) {
  const fill = useRef<HTMLDivElement>(null);
  const fast = useGame((s) => s.depts[dept].gens[tier].owned.gt(0) && cycleSec(dept, tier, getMods()) < BALANCE.fastCycleSec);
  const label = useGame((s) => rateLabel(s, dept, tier));

  useEffect(() => {
    let raf = 0;
    let last = -1;
    const loop = () => {
      const s = useGameStore.getState().game;
      const g = s?.depts[dept].gens[tier];
      if (g && fill.current) {
        const p = fast ? 1 : g.owned.gt(0) ? g.progress : 0;
        if (p !== last) {
          fill.current.style.transition = p < last ? 'none' : 'width 0.1s linear';
          fill.current.style.width = `${(p * 100).toFixed(1)}%`;
          last = p;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [dept, tier, fast]);

  return (
    <div className="striped" role="progressbar" aria-label={label}>
      <div ref={fill} className="striped-fill" style={{ width: 0 }} />
      <span className="striped-label ol" style={{ fontSize: label.length > 20 ? 12 : label.length > 15 ? 13.5 : 15 }}>
        {label}
      </span>
    </div>
  );
}

/** What a tier produces: the department resource for tier 1, units of the tier below otherwise. */
export function outputUnit(dept: DeptId, tier: number): string {
  return tier === 0 ? t(`dept.${dept}.unitShort`) : t(`gen.${dept}.${tier - 1}.plural`);
}

function rateLabel(s: GameState, dept: DeptId, tier: number): string {
  const mods = getMods();
  const unit = outputUnit(dept, tier);
  const owned = s.depts[dept].gens[tier].owned;
  if (owned.lte(0)) return t('office.perSecUnit', { n: 0, unit });
  const perSec = tierRatePerSec(s, dept, tier, mods);
  const cyc = cycleSec(dept, tier, mods);
  if (perSec.gte(1) || cyc < BALANCE.fastCycleSec) {
    return t('office.perSecUnit', { n: formatNumber(perSec, s.settings.notation), unit });
  }
  const perCycle = perSec.mul(cyc);
  return t('office.perCycleUnit', { n: formatNumber(perCycle, s.settings.notation), unit, s: +cyc.toFixed(1) });
}

/** Floating "+VIS" numbers over the tier 1 row of the visible department. */
function Floaters({ dept }: { dept: DeptId }) {
  const floaters = useGameStore((s) => s.floaters);
  return (
    <>
      {floaters
        .filter((f) => f.dept === dept)
        .map((f) => (
          <span key={f.id} className="floater floater-short ol" style={{ left: '55%', top: 10, fontSize: 18 }}>
            {f.text}
          </span>
        ))}
    </>
  );
}

function hireLabel(s: GameState, dept: DeptId, tier: number, amount: 1 | 10 | 'max'): { text: string; ok: boolean } {
  const cfg = DEPARTMENTS[dept].tiers[tier];
  if (!isTierUnlocked(s, dept, tier)) return { text: t('office.tierLocked', { rank: rankShort(cfg.unlockRank) }), ok: false };
  const mods = getMods();
  const max = maxAffordable(s, dept, tier, mods);
  const name = genShort(dept, tier);
  const verb = t(`gen.${dept}.${tier}.verb`);
  const want = amount === 'max' ? D(1) : D(amount);
  if (max.gte(want)) {
    const n = amount === 'max' ? max : want;
    return { text: t('office.hire', { verb, n: formatInt(n, s.settings.notation), name }), ok: true };
  }
  // Tier 1 is paid in VIS; higher tiers only in units of the tier below. Show what is missing.
  const total = bulkCost(s, dept, tier, want, mods);
  const have = tier === 0 ? s.vis : s.depts[dept].gens[tier - 1].owned;
  const missing = formatNumber(dmin(total.sub(have).max(0).ceil(), total.ceil()), s.settings.notation);
  const unit = tier === 0 ? t('currency.visShort') : t(`gen.${dept}.${tier - 1}.plural`);
  return { text: t('office.needed', { cost: `${missing} ${unit}` }), ok: false };
}

export const GeneratorRow = memo(function GeneratorRow({ dept, tier }: { dept: DeptId; tier: number }) {
  const icon = GEN_ICONS[DEPARTMENTS[dept].tiers[tier].icon];
  const buyAmount = useGameStore((s) => s.buyAmount);
  const count = useGame((s) => formatInt(s.depts[dept].gens[tier].owned, s.settings.notation));
  const fillPct = useGame((s) => {
    const o = s.depts[dept].gens[tier].owned.floor();
    if (o.lte(0)) return 0;
    const next = D(10).pow(Math.floor(o.log10()) + 1);
    return Math.round(o.div(next).toNumber() * 100);
  });
  const cv = cvId(dept, tier);
  const level = useGame((s) => cvState(s, cv).level);
  const cvCards = useGame((s) => cvState(s, cv).cards);
  const cvReady = useGame((s) => canUpgradeCv(s, cv));
  const cvNeed = cvCardsNeeded(level);
  const hireText = useGame((s) => hireLabel(s, dept, tier, buyAmount).text);
  const canHire = useGame((s) => hireLabel(s, dept, tier, buyAmount).ok);
  const locked = useGame((s) => !isTierUnlocked(s, dept, tier));
  const hire = useGameStore((s) => s.hire);
  const tap = useGameStore((s) => s.tap);
  const canTap = useGame((s) => s.depts[dept].gens[tier].owned.gt(0));
  const iconRef = useRef<HTMLButtonElement>(null);
  const onTap = () => {
    tap(dept, tier);
    const el = iconRef.current;
    if (el && canTap) {
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    }
  };
  const openModal = useGameStore((s) => s.openModal);
  const btnRef = useRef<HTMLButtonElement>(null);

  const onHire = () => {
    hire(dept, tier);
    const el = btnRef.current;
    if (el && canHire) {
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    }
  };

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', opacity: locked ? 0.75 : 1 }}>
      <div style={{ width: 96, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 1 }}>
        <span
          style={{
            background: '#fff',
            border: '3px solid var(--outline)',
            borderRadius: 8,
            padding: '0 6px',
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            marginBottom: -6,
            position: 'relative',
            zIndex: 2,
          }}
          aria-label={t('coworkers.level', { n: level })}
        >
          <CardsIcon size={14} />
          <span className="ol" style={{ fontSize: 16, color: 'var(--blue)' }}>
            {level}
          </span>
        </span>
        <button
          ref={iconRef}
          type="button"
          onClick={onTap}
          aria-label={t('office.tapAria', { name: genShort(dept, tier) })}
          style={{
            padding: 0,
            cursor: canTap ? 'pointer' : 'default',
            width: 78,
            height: 78,
            borderRadius: 999,
            background: 'var(--blue)',
            border: '4px solid var(--outline)',
            boxShadow: '0 0 0 5px var(--panel-hi), inset 0 -8px 0 var(--blue-shade)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon spec={icon} size={50} stroke={3.5} />
        </button>
        <span
          className="ol"
          style={{
            marginTop: -6,
            width: 92,
            textAlign: 'center',
            fontSize: 15,
            padding: '2px 0',
            border: '3px solid var(--outline)',
            borderRadius: 999,
            background: `linear-gradient(90deg, var(--blue) ${fillPct}%, var(--panel-border) ${fillPct}%)`,
            position: 'relative',
            zIndex: 2,
          }}
        >
          {count}
        </span>
      </div>
      <div
        style={{
          flexGrow: 1,
          minWidth: 0,
          marginLeft: -18,
          background: 'var(--panel)',
          border: '4px solid var(--panel-border)',
          borderRadius: 14,
          padding: '8px 8px 8px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          position: 'relative',
        }}
      >
        {tier === 0 && <Floaters dept={dept} />}
        <CycleBar dept={dept} tier={tier} />
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            ref={btnRef}
            type="button"
            className={`chunky ol ${canHire ? 'green' : 'grey'}`}
            style={{ flexGrow: 1, fontSize: hireText.length > 18 ? 15 : 17, minWidth: 0 }}
            onClick={onHire}
            aria-disabled={!canHire || undefined}
          >
            {hireText}
          </button>
          <button
            type="button"
            className={`chunky ${cvReady ? 'green glow' : 'blue'}`}
            style={{ width: 44, padding: 0, flexShrink: 0, position: 'relative' }}
            onClick={() => openModal({ type: 'cv', id: cv })}
            aria-label={t('cv.upgradeAria', { name: genShort(dept, tier), n: level, have: cvCards, need: cvNeed ?? cvCards })}
          >
            <UpgradeCardIcon />
            <span className="ol ol-sm" style={{ position: 'absolute', bottom: -9, left: '50%', transform: 'translateX(-50%)', fontSize: 11, background: 'var(--outline)', borderRadius: 5, padding: '0 4px', whiteSpace: 'nowrap', color: cvReady ? 'var(--green)' : '#fff' }}>
              {cvNeed === null ? t('cv.max') : `${cvCards}/${cvNeed}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
});
