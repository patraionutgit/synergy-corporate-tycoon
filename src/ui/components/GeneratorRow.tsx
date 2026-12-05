import { memo, useEffect, useRef, useState } from 'react';
import { BALANCE } from '../../content/balance';
import { DEPARTMENTS, type DeptId } from '../../content/departments';
import { DEPT_ICONS, InsightIcon, GEN_ICONS, Icon, UpgradeCardIcon, VisIcon } from '../../assets/icons';
import { cvId } from '../../content/cvs';
import { canUpgradeCv, cvCardsNeeded, cvState, hasCvCards } from '../../engine/cvs';
import { t } from '../../content/strings/i18n';
import { D } from '../../engine/decimal';
import { formatInt, formatNumber } from '../../engine/format';
import { bulkPrevCost, bulkResCost, bulkVisCost, buyCount, canUnlockTier, isTierOpened, isTierRankOpen, tierUnlockCost, isAutomated, ownedBarFill, cycleSec, isTierUnlocked, tierRatePerSec, perCyclePayout, comboMult, type BuyAmount } from '../../engine/production';
import { usePress, useReleasePress } from '../hooks';
import { getMods, useGame, useGameStore } from '../../store/gameStore';
import { genName, genShort } from '../helpers';
import type { GameState } from '../../engine/types';

/** Progress bar driven by rAF straight from the engine state (no React re-render per frame). */
function CycleBar({ dept, tier }: { dept: DeptId; tier: number }) {
  const fill = useRef<HTMLDivElement>(null);
  const fast = useGame(
    (s) => s.depts[dept].gens[tier].owned.gt(0) && isAutomated(s, dept, tier) && cycleSec(dept, tier, getMods(), s) <= BALANCE.fastCycleSec,
  );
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
  const cyc = cycleSec(dept, tier, mods, s);
  if (!isAutomated(s, dept, tier)) {
    // Manual: what one tapped cycle makes.
    const one = perCyclePayout(s, dept, tier, mods);
    if (!s.depts[dept].gens[tier].running) return t('office.tapToStart', { n: formatNumber(one, s.settings.notation), unit });
    return t('office.perCycleUnit', { n: formatNumber(one, s.settings.notation), unit, s: +cyc.toFixed(1) });
  }
  if (cyc <= BALANCE.fastCycleSec) {
    return t('office.perSecUnit', { n: formatNumber(perSec, s.settings.notation), unit });
  }
  const perCycle = perCyclePayout(s, dept, tier, mods);
  return t('office.perCycleUnit', { n: formatNumber(perCycle, s.settings.notation), unit, s: +cyc.toFixed(1) });
}

/** Floating "+VIS" numbers over the tier 1 row of the visible department. */
function Floaters({ dept, tier }: { dept: DeptId; tier: number }) {
  const floaters = useGameStore((s) => s.floaters);
  return (
    <>
      {floaters
        .filter((f) => f.dept === dept && f.tier === tier)
        .map((f) => (
          <span key={f.id} className={`floater floater-short ol${f.crit ? ' floater-crit' : ''}`} style={{ left: f.crit ? '40%' : '55%', top: 10, fontSize: f.crit ? 20 : 18 }}>
            {f.text}
          </span>
        ))}
    </>
  );
}

function hireLabel(s: GameState, dept: DeptId, tier: number, amount: BuyAmount): { text: string; ok: boolean } {
  const cfg = DEPARTMENTS[dept].tiers[tier];
  if (!isTierRankOpen(s, dept, tier)) return { text: t('office.tierLocked', { n: cfg.unlockYear }), ok: false };
  const mods = getMods();
  const name = genShort(dept, tier);
  const verb = t(`gen.${dept}.${tier}.verb`);
  const fixed = typeof amount === 'number';
  const n = buyCount(s, dept, tier, amount, mods);
  // Fixed counts need the whole amount; 1% / 10% / max need at least one unit.
  if (fixed ? n.gte(amount) : n.gte(1)) {
    return { text: t('office.hire', { verb, n: formatInt(n, s.settings.notation), name }), ok: true };
  }
  const want = fixed ? D(amount) : D(1);
  // Not affordable yet: same label on a grey button, it turns green once you can pay.
  return { text: t('office.hire', { verb, n: formatInt(want, s.settings.notation), name }), ok: false };
}

/**
 * What a purchase needs, shown in a bubble over the button when you tap it
 * without enough: each resource with the amount, red if you are short.
 */
function CostBubble({ dept, tier, unlocking }: { dept: DeptId; tier: number; unlocking: boolean }) {
  const buyAmount = useGameStore((s) => s.buyAmount);
  const rows = useGame((s) => {
    const n = s.settings.notation;
    if (unlocking) {
      const cost = tierUnlockCost(tier);
      return JSON.stringify([{ k: 'res', need: formatNumber(cost, n), ok: s.depts[dept].resource.gte(cost) }]);
    }
    const want = D(typeof buyAmount === 'number' ? buyAmount : 1);
    const vis = bulkVisCost(want, dept, tier);
    const list = [];
    if (tier > 0) {
      const prev = bulkPrevCost(s, dept, tier, want, getMods());
      list.push({ k: 'prev', need: formatNumber(prev.ceil(), n), ok: s.depts[dept].gens[tier - 1].owned.gte(prev) });
    }
    const res = bulkResCost(want, tier);
    list.push({ k: 'res', need: formatNumber(res, n), ok: s.depts[dept].resource.gte(res) });
    list.push({ k: 'vis', need: formatNumber(vis, n), ok: s.vis.gte(vis) });
    return JSON.stringify(list);
  });
  const list = JSON.parse(rows) as { k: 'res' | 'prev' | 'vis'; need: string; ok: boolean }[];
  const icon = (k: string) =>
    k === 'vis' ? <VisIcon size={20} /> : k === 'res' ? <Icon spec={DEPT_ICONS[dept]} size={20} stroke={3} /> : <Icon spec={GEN_ICONS[DEPARTMENTS[dept].tiers[tier - 1].icon]} size={20} stroke={3} />;
  return (
    <div className="cost-bubble" role="status">
      {list.map((r) => (
        <span key={r.k} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {icon(r.k)}
          <span className="ol ol-sm" style={{ fontSize: 16, color: r.ok ? 'var(--green)' : 'var(--red)' }}>
            {r.need}
          </span>
        </span>
      ))}
    </div>
  );
}

export const GeneratorRow = memo(function GeneratorRow({ dept, tier }: { dept: DeptId; tier: number }) {
  const icon = GEN_ICONS[DEPARTMENTS[dept].tiers[tier].icon];
  const buyAmount = useGameStore((s) => s.buyAmount);
  const count = useGame((s) => formatInt(s.depts[dept].gens[tier].owned, s.settings.notation));
  const fillPct = useGame((s) => Math.round(ownedBarFill(s.depts[dept].gens[tier]) * 100));
  const cv = cvId(dept, tier);
  const level = useGame((s) => cvState(s, cv).level);
  const cvCards = useGame((s) => cvState(s, cv).cards);
  const cvReady = useGame((s) => canUpgradeCv(s, cv));
  const pending = useGame((s) => s.depts[dept].gens[tier].pendingInsights ?? 0);
  const notation = useGame((s) => s.settings.notation);
  const collect = useGameStore((s) => s.collectInsights);
  const cvHasCards = useGame((s) => hasCvCards(s, cv));
  const cvNeed = cvCardsNeeded(level);
  const hireText = useGame((s) => hireLabel(s, dept, tier, buyAmount).text);
  const canHire = useGame((s) => hireLabel(s, dept, tier, buyAmount).ok);
  const locked = useGame((s) => !isTierUnlocked(s, dept, tier));
  // Locked by saved work (not by rank): the row offers "UNLOCK <NAME>".
  const toUnlock = useGame((s) => isTierRankOpen(s, dept, tier) && !isTierOpened(s, dept, tier));
  const canUnlock = useGame((s) => canUnlockTier(s, dept, tier));
  const isNextLock = useGame((s) => tier === (s.depts[dept].tiersOpen ?? 1));
  const saveRatio = useGame((s) => Math.min(1, s.depts[dept].resource.div(tierUnlockCost(tier)).toNumber()));
  const saveText = useGame((s) =>
    t('office.saveToUnlock', { n: formatNumber(tierUnlockCost(tier), s.settings.notation), unit: t(`dept.${dept}.unit`) }),
  );
  const unlock = useGameStore((s) => s.unlockTier);
  const [showCost, setShowCost] = useState(false);
  const costTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashCost = () => {
    setShowCost(true);
    if (costTimer.current) clearTimeout(costTimer.current);
    costTimer.current = setTimeout(() => setShowCost(false), 2500);
  };
  useEffect(() => () => {
    if (costTimer.current) clearTimeout(costTimer.current);
  }, []);
  const hire = useGameStore((s) => s.hire);
  const tap = useGameStore((s) => s.tap);
  const canTap = useGame((s) => s.depts[dept].gens[tier].owned.gt(0));
  const idle = useGame((s) => s.depts[dept].gens[tier].owned.gt(0) && !isAutomated(s, dept, tier) && !s.depts[dept].gens[tier].running);
  const combo = useGame((s) => Math.round(comboMult(s, dept, tier) * 10) / 10);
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

  // Hires when the finger lifts (a scroll starting on it does nothing); hold it to keep hiring every 0.4 s.
  const hirePress = useReleasePress(() => {
    if (toUnlock ? !canUnlock : !canHire) flashCost();
    if (toUnlock) unlock(dept, tier);
    else onHire();
  });
  const tapPress = usePress(onTap);
  const collectPress = usePress(() => collect(dept, tier));

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', opacity: locked && !canUnlock ? 0.75 : 1 }}>
      <div style={{ width: 96, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 1 }}>
        <button
          type="button"
          {...collectPress}
          disabled={pending <= 0}
          className={pending > 0 ? 'bounce' : undefined}
          aria-label={t('office.collectInsights', { n: pending })}
          style={{
            background: '#fff',
            border: '3px solid var(--outline)',
            borderRadius: 8,
            padding: '0 6px',
            minHeight: 26,
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            marginBottom: -6,
            position: 'relative',
            zIndex: 2,
            visibility: pending > 0 ? 'visible' : 'hidden',
          }}
        >
          <InsightIcon size={16} />
          <span className="ol" style={{ fontSize: 16, color: 'var(--blue)' }}>
            +{formatNumber(pending, notation)}
          </span>
        </button>
        {combo > 1 && (
          <span key={combo} className="ol ol-sm combo-tag" aria-live="polite" style={{ position: 'absolute', top: 30, left: -6, zIndex: 3 }}>
            {t('office.combo', { n: combo.toFixed(1) })}
          </span>
        )}
        {idle && (
          <span className="ol ol-sm bounce" aria-hidden="true" style={{ position: 'absolute', top: 18, right: -4, zIndex: 3, background: 'var(--green)', border: '2px solid var(--outline)', borderRadius: 6, fontSize: 12, padding: '0 4px' }}>
            {t('office.tap')}
          </span>
        )}
        <button
          ref={iconRef}
          type="button"
          className={idle ? 'tap-me' : undefined}
          {...tapPress}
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
        <Floaters dept={dept} tier={tier} />
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <div style={{ flexGrow: 1, minWidth: 0 }}>
            {toUnlock ? (
              <div className="striped" role="progressbar" aria-label={saveText}>
                <div style={{ height: '100%', width: `${saveRatio * 100}%`, background: 'var(--gold)', borderRadius: 999 }} />
                <span className="striped-label ol" style={{ fontSize: saveText.length > 24 ? 12 : 14 }}>
                  {isNextLock ? saveText : t('office.unlockPrevFirst', { name: genName(dept, tier - 1) })}
                </span>
              </div>
            ) : (
              <CycleBar dept={dept} tier={tier} />
            )}
          </div>
          <button
            type="button"
            className="chunky blue ol"
            onClick={() => openModal({ type: 'roleInfo', dept, tier })}
            aria-label={t('roleInfo.aria', { name: genShort(dept, tier) })}
            style={{ width: 44, flexShrink: 0, padding: 0, minHeight: 0, height: 28, fontSize: 18, lineHeight: 1 }}
          >
            i
          </button>
        </div>
        <div style={{ display: 'flex', gap: 6, position: 'relative' }}>
          {showCost && <CostBubble dept={dept} tier={tier} unlocking={toUnlock} />}
          <button
            ref={btnRef}
            type="button"
            className={`chunky ol ${(toUnlock ? canUnlock : canHire) ? 'green' : 'grey'}${toUnlock && canUnlock ? ' glow' : ''}`}
            style={{ flexGrow: 1, fontSize: hireText.length > 18 ? 15 : 17, minWidth: 0 }}
            {...hirePress}
            aria-disabled={!canHire || undefined}
          >
            {toUnlock ? t('office.unlockTier', { name: genShort(dept, tier) }) : hireText}
          </button>
          <button
            type="button"
            className={`chunky ${cvReady ? 'green glow' : 'blue'}`}
            style={{ width: 44, padding: 0, flexShrink: 0, position: 'relative' }}
            onClick={() => openModal({ type: 'cv', id: cv })}
            aria-label={t('cv.upgradeAria', { name: genShort(dept, tier), n: level, have: cvCards, need: cvNeed ?? cvCards })}
          >
            <UpgradeCardIcon />
            <span className="ol ol-sm" style={{ position: 'absolute', bottom: -9, left: '50%', transform: 'translateX(-50%)', fontSize: 11, background: 'var(--outline)', borderRadius: 5, padding: '0 4px', whiteSpace: 'nowrap', color: cvHasCards ? 'var(--green)' : '#fff' }}>
              {cvNeed === null ? t('cv.max') : `${cvCards}/${cvNeed}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
});
