import { useEffect, useRef } from 'react';
import { DEPARTMENTS, DEPT_IDS, TIER_COUNT, type DeptId } from '../../content/departments';
import { DEPT_ICONS, GEN_ICONS, Icon, LockIcon } from '../../assets/icons';
import { t, tList } from '../../content/strings/i18n';
import { formatDuration, formatNumber } from '../../engine/format';
import { assistantActive, assistantIntervalSec, presentGain } from '../../engine/present';
import { isDeptUnlocked } from '../../engine/state';
import { maxAffordable } from '../../engine/production';
import { getMods, useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, OutlinedText, SpeechBubble } from '../components/basics';
import { GeneratorRow } from '../components/GeneratorRow';
import { OkrStrip, TopBar } from '../components/TopBar';
import { deptName, rankName, resName } from '../helpers';

function DeptTab({ dept }: { dept: DeptId }) {
  const current = useGameStore((s) => s.dept);
  const setDept = useGameStore((s) => s.setDept);
  const unlocked = useGame((s) => isDeptUnlocked(s, dept));
  // Badge: how many tiers you can hire right now.
  const badge = useGame((s) => {
    if (!isDeptUnlocked(s, dept)) return '!';
    let n = 0;
    for (let i = 0; i < TIER_COUNT; i++) if (maxAffordable(s, dept, i, getMods()).gt(0)) n++;
    return n ? String(n) : '';
  });
  const on = current === dept;
  return (
    <button
      type="button"
      aria-label={deptName(dept)}
      aria-pressed={on}
      onClick={() => setDept(dept)}
      style={{
        position: 'relative',
        flex: '0 0 auto',
        width: 48,
        border: 0,
        borderRight: '3px solid var(--panel-border)',
        borderBottom: `5px solid ${on ? 'var(--gold)' : 'var(--panel)'}`,
        background: on ? 'var(--tab-on)' : 'var(--panel)',
        padding: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 56,
        opacity: unlocked || on ? 1 : 0.8,
      }}
    >
      <Icon spec={DEPT_ICONS[dept]} size={28} />
      {badge && (
        <span className="badge ol ol-sm" style={{ top: -2, right: 2, background: unlocked ? 'var(--blue)' : 'var(--green)' }}>
          {badge}
        </span>
      )}
    </button>
  );
}

function DeptBar() {
  const dept = useGameStore((s) => s.dept);
  const amount = useGame((s) => (isDeptUnlocked(s, dept) ? formatNumber(s.depts[dept].resource, s.settings.notation) : t('office.locked')));
  return (
    <div style={{ display: 'flex', background: 'var(--panel-hi)', borderBottom: '4px solid var(--panel-border)' }}>
      <div
        style={{
          flexGrow: 1,
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 10px',
          background: 'var(--panel)',
          borderRight: '3px solid var(--panel-border)',
        }}
        aria-label={`${resName(dept)}: ${amount}`}
      >
        <Icon spec={DEPT_ICONS[dept]} size={34} />
        <span className="ol" style={{ fontSize: 24, whiteSpace: 'nowrap', overflow: 'hidden' }}>
          {amount}
        </span>
      </div>
      <div style={{ display: 'flex', overflowX: 'auto' }}>
        {DEPT_IDS.map((d) => (
          <DeptTab key={d} dept={d} />
        ))}
      </div>
    </div>
  );
}

function Controls() {
  const buyAmount = useGameStore((s) => s.buyAmount);
  const cycle = useGameStore((s) => s.cycleBuyAmount);
  const openModal = useGameStore((s) => s.openModal);
  const boostLeft = useGame((s) => (s.time < s.boostUntil ? formatDuration(s.boostUntil - s.time) : ''));
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8, padding: '8px 10px 4px', position: 'relative' }}>
      <button
        type="button"
        onClick={() => openModal({ type: 'boost' })}
        style={{
          position: 'absolute',
          left: 10,
          top: 10,
          background: '#fff',
          color: '#2F8A2B',
          border: '3px solid var(--outline)',
          borderRadius: 8,
          font: '400 15px var(--font-display)',
          padding: '2px 8px',
          minHeight: 32,
          zIndex: 2,
        }}
      >
        {boostLeft ? t('office.coffeeBreakActive', { time: boostLeft }) : t('office.coffeeBreak')}
      </button>
      <ChunkyButton
        tone="green"
        size={18}
        onClick={cycle}
        ariaLabel={t('office.buyAmount', { n: String(buyAmount) })}
        style={{ borderRadius: '8px 18px 18px 8px', padding: '4px 16px', minWidth: 64, ['--cs' as string]: 'var(--green-shade)' }}
      >
        {buyAmount === 'max' ? 'MAX' : `x${buyAmount}`}
      </ChunkyButton>
      <ChunkyButton
        tone={boostLeft ? 'gold' : 'dark'}
        size={18}
        onClick={() => openModal({ type: 'boost' })}
        ariaLabel={t('office.boostAria')}
        style={{ color: boostLeft ? '#fff' : 'var(--green)', padding: '4px 10px' }}
      >
        x2
      </ChunkyButton>
    </div>
  );
}

function PresentButton({ dept }: { dept: DeptId }) {
  const hasGain = useGame((s) => s.depts[dept].resource.gt(0));
  const gainText = useGame((s) => formatNumber(presentGain(s, dept, getMods()), s.settings.notation));
  const stockText = useGame((s) => formatNumber(s.depts[dept].resource, s.settings.notation));
  const unit = t(`dept.${dept}.unitShort`);
  const cooldown = useGame((s) => s.depts[dept].presentCooldown > 0);
  const auto = useGame((s) => (assistantActive(s) ? assistantIntervalSec(s.rank) : 0));
  const automated = useGame(() => getMods().automated[dept]);
  const floaters = useGameStore((s) => s.floaters);
  const presentWork = useGameStore((s) => s.presentWork);
  const tutorial = useGame((s) => s.tutorialStep === 2);
  const can = hasGain && !cooldown;

  return (
    <div style={{ position: 'relative', padding: '4px 10px 0' }}>
      {floaters
        .filter((f) => f.dept === dept)
        .map((f) => (
          <span key={f.id} className="floater ol" style={{ left: '50%', top: -6 }}>
            {f.text}
          </span>
        ))}
      <ChunkyButton
        tone={can ? 'gold' : 'grey'}
        onClick={() => presentWork(dept)}
        disabled={!can}
        ariaLabel={hasGain ? t('office.presentAria', { amount: stockText, unit: t(`dept.${dept}.unit`), vis: gainText }) : undefined}
        className={can && tutorial ? 'glow' : ''}
        style={{ width: '100%', minHeight: 54, justifyContent: 'space-between', padding: '4px 10px' }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left' }}>
          <Icon spec={GEN_ICONS.projector} size={30} />
          <span style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <span style={{ fontSize: 18 }}>{cooldown ? t('office.presentCooldown') : hasGain ? t('office.present') : t('office.presentNothing')}</span>
            {hasGain && (
              <span className="ol-sm" style={{ fontSize: 12, color: 'var(--outline)', textShadow: 'none', fontFamily: 'var(--font-body)', fontWeight: 900 }}>
                {t('office.presentUses', { amount: stockText, unit })} →
              </span>
            )}
          </span>
        </span>
        {hasGain && (
          <span style={{ fontSize: 18, color: '#fff' }}>
            +{gainText} {t('currency.visShort')}
          </span>
        )}
      </ChunkyButton>
      {(auto > 0 || automated) && (
        <div style={{ font: '800 12px var(--font-body)', color: 'var(--text-soft)', textAlign: 'center', marginTop: 4 }}>
          {automated ? t('office.automated', { name: t('card.python.name') }) : t('office.assistant', { s: +auto.toFixed(1) })}
        </div>
      )}
    </div>
  );
}

function LockedPanel({ dept }: { dept: DeptId }) {
  const setScreen = useGameStore((s) => s.setScreen);
  const rank = DEPARTMENTS[dept].unlockRank;
  return (
    <div
      className="panel"
      style={{ margin: '20px 10px 0', padding: '22px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}
    >
      <LockIcon />
      <OutlinedText size={24}>{t('office.deptLocked', { dept: deptName(dept).toUpperCase() })}</OutlinedText>
      <span style={{ font: '800 14px var(--font-body)', color: 'var(--text-soft)' }}>{t(`dept.${dept}.locked`, { rank: rankName(rank) })}</span>
      <ChunkyButton onClick={() => setScreen('okrs')} style={{ padding: '10px 18px' }}>
        {t('office.goToReview')}
      </ChunkyButton>
    </div>
  );
}

function Tutorial() {
  const step = useGame((s) => s.tutorialStep);
  const advance = useGameStore((s) => s.advanceTutorial);
  const lines = tList('hr.tutorial');
  // Steps 2 and 3 wait for an action (present, hire); the rest are tap-to-continue.
  const waiting = step === 2 || step === 3;
  if (step >= lines.length) return null;
  return (
    <div style={{ padding: '8px 10px 0' }}>
      <div role="status" onClick={waiting ? undefined : () => advance()} style={{ cursor: waiting ? 'default' : 'pointer' }}>
        <SpeechBubble name={t('hr.short')}>
          {lines[step]}
          {!waiting && <span style={{ display: 'block', font: '900 12px var(--font-body)', color: '#4FA83A', marginTop: 4 }}>▶ {t('common.ok')}</span>}
        </SpeechBubble>
      </div>
    </div>
  );
}

export function Office() {
  const dept = useGameStore((s) => s.dept);
  const unlocked = useGame((s) => isDeptUnlocked(s, dept));
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [dept]);

  return (
    <div className="screen carpet">
      <TopBar />
      <OkrStrip />
      <DeptBar />
      <div ref={scroller} className="scroll">
        <Controls />
        <Tutorial />
        {unlocked ? (
          <>
            <PresentButton dept={dept} />
            <section style={{ padding: '14px 10px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {Array.from({ length: TIER_COUNT }, (_, i) => (
                <GeneratorRow key={`${dept}-${i}`} dept={dept} tier={i} />
              ))}
            </section>
          </>
        ) : (
          <LockedPanel dept={dept} />
        )}
      </div>
    </div>
  );
}
