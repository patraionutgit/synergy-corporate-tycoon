import { useEffect, useRef, useState } from 'react';
import { DEPARTMENTS, DEPT_IDS, type DeptId } from '../../content/departments';
import { DEPT_ICONS, Icon, InsightIcon, LockIcon } from '../../assets/icons';
import { MANAGER, cvId } from '../../content/cvs';
import { canUpgradeCv, cvState, isCvAvailable } from '../../engine/cvs';
import { t, tList } from '../../content/strings/i18n';
import { formatDuration, formatNumber } from '../../engine/format';
import { deptUnlockProgress, isDeptUnlocked } from '../../engine/state';
import { BUY_AMOUNTS, visibleTierCount, type BuyAmount } from '../../engine/production';
import { useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, OutlinedText, SpeechBubble } from '../components/basics';
import { GeneratorRow } from '../components/GeneratorRow';
import { OkrStrip, TopBar } from '../components/TopBar';
import { deptName, resName } from '../helpers';

/** Department tab. The selected one grows and shows that department's work stock. */
function DeptTab({ dept }: { dept: DeptId }) {
  const current = useGameStore((s) => s.dept);
  const setDept = useGameStore((s) => s.setDept);
  const unlocked = useGame((s) => isDeptUnlocked(s, dept));
  const amount = useGame((s) => formatNumber(s.depts[dept].resource, s.settings.notation));
  // Badge: Insights waiting to be collected in this department (hidden when there are none).
  const badge = useGame((s) => {
    if (!isDeptUnlocked(s, dept)) return '';
    const n = s.depts[dept].gens.reduce((a, g) => a + (g.pendingInsights ?? 0), 0);
    return n > 0 ? formatNumber(n, s.settings.notation) : '';
  });
  // "!" on a department that just opened, until its first role reaches 2.
  const fresh = useGame((s) => dept !== DEPT_IDS[0] && isDeptUnlocked(s, dept) && s.depts[dept].gens[0].owned.lt(2));
  const on = current === dept;
  return (
    <button
      type="button"
      aria-label={unlocked ? `${deptName(dept)}: ${amount} ${resName(dept)}` : deptName(dept)}
      aria-pressed={on}
      onClick={() => setDept(dept)}
      style={{
        position: 'relative',
        flex: on ? '1 1 auto' : '0 0 56px',
        minWidth: 56,
        border: 0,
        borderRight: '3px solid var(--panel-border)',
        borderBottom: `5px solid ${on ? 'var(--gold)' : 'var(--panel)'}`,
        background: on ? 'var(--tab-on)' : 'var(--panel)',
        padding: on ? '0 10px' : 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        minHeight: 58,
        opacity: unlocked || on ? 1 : 0.8,
        transition: 'flex 0.2s ease',
      }}
    >
      {on ? (
        <>
          <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
            <Icon spec={DEPT_ICONS[dept]} size={28} />
            <span className="ol ol-sm" style={{ fontSize: 9, color: 'var(--gold)', whiteSpace: 'nowrap' }}>{t(`dept.${dept}.tab`)}</span>
          </span>
          <span className="ol" style={{ fontSize: 22, whiteSpace: 'nowrap', overflow: 'hidden' }}>
            {unlocked ? amount : t('office.locked')}
          </span>
        </>
      ) : (
        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
          <Icon spec={DEPT_ICONS[dept]} size={24} />
          <span className="ol ol-sm" style={{ fontSize: 8.5, whiteSpace: 'nowrap', letterSpacing: '-0.02em' }}>{t(`dept.${dept}.tab`)}</span>
        </span>
      )}
      {fresh && (
        <span className="badge ol bounce" aria-label={t('office.newDept')} style={{ top: -4, left: 2, right: 'auto', background: 'var(--red)', color: '#fff', minWidth: 20, height: 20, fontSize: 15, lineHeight: '15px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>
          !
        </span>
      )}
      {badge && (
        <span className="badge ol ol-sm" style={{ top: -2, right: 2, background: 'var(--white, #fff)', color: '#2F8BD6', display: 'flex', alignItems: 'center', gap: 2, padding: '0 5px' }}>
          <InsightIcon size={12} />+{badge}
        </span>
      )}
    </button>
  );
}

function DeptBar() {
  return (
    <div style={{ display: 'flex', background: 'var(--panel-hi)', borderBottom: '4px solid var(--panel-border)', zoom: 1.25 }}>
      {DEPT_IDS.map((d) => (
        <DeptTab key={d} dept={d} />
      ))}
    </div>
  );
}

/** Blue Manager CV of the current department: doubles everything in it per level. */
function ManagerCvButton({ dept }: { dept: DeptId }) {
  const id = cvId(dept, MANAGER);
  const level = useGame((s) => cvState(s, id).level);
  const ready = useGame((s) => canUpgradeCv(s, id));
  const unlocked = useGame((s) => isDeptUnlocked(s, dept) && isCvAvailable(s, id));
  const openModal = useGameStore((s) => s.openModal);
  if (!unlocked) return null;
  return (
    <ChunkyButton
      tone={ready ? 'green' : 'blue'}
      size={14}
      className={ready ? 'glow' : ''}
      onClick={() => openModal({ type: 'cv', id })}
      ariaLabel={t('cv.managerAria', { dept: deptName(dept), n: level })}
      style={{ padding: '2px 8px', flexDirection: 'column', gap: 0, lineHeight: 1 }}
    >
      <span>{t('office.managerCv')}</span>
      <span style={{ fontSize: 12 }}>{t('coworkers.level', { n: level })}</span>
    </ChunkyButton>
  );
}

const buyLabel = (a: BuyAmount) => (a === 'max' ? 'MAX' : typeof a === 'string' ? a : `x${a}`);

/** Buy amount button: tapping it slides out the choices to its left (1, 10, 100, 1%, 10%, MAX). */
function BuyAmountPicker() {
  const buyAmount = useGameStore((s) => s.buyAmount);
  const setBuyAmount = useGameStore((s) => s.setBuyAmount);
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: 'relative' }}>
      {open && <div aria-hidden="true" onClick={() => setOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 19 }} />}
      {open && (
        <div className="buy-menu" role="menu" aria-label={t('office.buyAmount', { n: String(buyAmount) })}>
          {BUY_AMOUNTS.map((a) => (
            <button
              key={String(a)}
              type="button"
              role="menuitemradio"
              aria-checked={a === buyAmount}
              className={`chunky ol ${a === buyAmount ? 'green' : 'grey'}`}
              style={{ fontSize: 15, minWidth: 46, padding: '4px 6px' }}
              onClick={() => {
                setBuyAmount(a);
                setOpen(false);
              }}
            >
              {buyLabel(a)}
            </button>
          ))}
        </div>
      )}
      <ChunkyButton
        tone="green"
        size={18}
        onClick={() => setOpen((o) => !o)}
        ariaLabel={t('office.buyAmount', { n: String(buyAmount) })}
        style={{ borderRadius: '8px 18px 18px 8px', padding: '4px 16px', minWidth: 64, position: 'relative', zIndex: 21, ['--cs' as string]: 'var(--green-shade)' }}
      >
        {buyLabel(buyAmount)} <span style={{ fontSize: 11, marginLeft: 2 }}>{open ? '▶' : '◀'}</span>
      </ChunkyButton>
    </div>
  );
}

/** Active production bonus (email x2 first, then campaigns), with its countdown. */
function BuffTimer() {
  const info = useGame((s) => {
    const b = s.buffs.filter((x) => x.prodMult && x.prodMult > 1 && s.time < x.until).sort((a, c) => Number(c.source === 'mail') - Number(a.source === 'mail') || c.until - a.until)[0];
    return b ? JSON.stringify({ x: +b.prodMult!.toFixed(2), dept: b.dept ?? '', left: formatDuration(b.until - s.time) }) : '';
  });
  if (!info) return null;
  const b = JSON.parse(info) as { x: number; dept: DeptId | ''; left: string };
  return (
    <div
      role="timer"
      aria-label={t('office.buffAria', { x: b.x, time: b.left })}
      className="ol ol-sm"
      style={{ display: 'flex', alignItems: 'center', gap: 4, background: '#9E7BEA', border: '3px solid var(--outline)', borderRadius: 8, padding: '2px 6px', minHeight: 32, fontSize: 14, whiteSpace: 'nowrap' }}
    >
      {b.dept && <Icon spec={DEPT_ICONS[b.dept]} size={18} />}
      ⚡ x{b.x} {b.left}
    </div>
  );
}

/** White two-line button for a boost paid with an ad: its name, and what it gives or the time left. */
function BoostButton({ label, sub, active, onClick }: { label: string; sub: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        background: active ? 'var(--gold)' : '#fff',
        color: active ? 'var(--outline)' : '#2F8A2B',
        border: '3px solid var(--outline)',
        borderRadius: 8,
        font: '400 13px/1.1 var(--font-display)',
        padding: '2px 7px',
        minHeight: 36,
        flexShrink: 0,
        whiteSpace: 'nowrap',
      }}
    >
      {label}
      <span style={{ display: 'block', fontSize: 14 }}>{sub}</span>
    </button>
  );
}

function Controls() {
  const openModal = useGameStore((s) => s.openModal);
  const boostLeft = useGame((s) => (s.time < s.boostUntil ? formatDuration(s.boostUntil - s.time) : ''));
  const tapLeft = useGame((s) => (s.time < s.tapBoostUntil ? formatDuration(s.tapBoostUntil - s.time) : ''));
  const dept = useGameStore((s) => s.dept);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 10px 6px', position: 'relative', zIndex: 5 }}>
      <BoostButton label={t('office.coffeeBreak')} sub={boostLeft ? t('office.coffeeBreakActive', { time: boostLeft }) : t('office.coffeeBreakIdle')} active={!!boostLeft} onClick={() => openModal({ type: 'boost' })} />
      <BoostButton label={t('office.tapBoost')} sub={tapLeft || t('office.tapBoostIdle')} active={!!tapLeft} onClick={() => openModal({ type: 'tapBoost' })} />
      <div style={{ flex: 1, minWidth: 0, display: 'flex', justifyContent: 'center' }}>
        <BuffTimer />
      </div>
      <ManagerCvButton dept={dept} />
      <BuyAmountPicker />
    </div>
  );
}

function LockedPanel({ dept }: { dept: DeptId }) {
  const setDept = useGameStore((s) => s.setDept);
  const req = DEPARTMENTS[dept].unlock;
  const notation = useGame((s) => s.settings.notation);
  const prereqOpen = useGame((s) => (req ? isDeptUnlocked(s, req.after) : true));
  const have = useGame((s) => deptUnlockProgress(s, dept)?.have ?? 0);
  const amount = formatNumber(req?.amount ?? 0, notation);
  const after = req ? resName(req.after) : '';
  const ratio = req ? Math.min(1, have / req.amount) : 0;
  return (
    <div
      className="panel"
      style={{ margin: '20px 10px 0', padding: '22px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}
    >
      <LockIcon />
      <OutlinedText size={24}>{t('office.deptLocked', { dept: deptName(dept).toUpperCase() })}</OutlinedText>
      <span style={{ font: '800 14px var(--font-body)', color: 'var(--text-soft)' }}>{t(`dept.${dept}.locked`, { amount, after })}</span>
      {req && prereqOpen && (
        <div style={{ width: '100%', position: 'relative', height: 26, border: '3px solid var(--outline)', borderRadius: 999, background: 'var(--panel-border)', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${ratio * 100}%`, background: 'var(--gold)' }} />
          <span className="ol ol-sm" style={{ position: 'absolute', inset: 0, fontSize: 14, lineHeight: '20px' }}>
            {t('office.unlockProgress', { have: formatNumber(have, notation), amount, after: after.toUpperCase() })}
          </span>
        </div>
      )}
      {req && (
        <ChunkyButton onClick={() => setDept(req.after)} style={{ padding: '10px 18px' }}>
          {deptName(req.after).toUpperCase()}
        </ChunkyButton>
      )}
    </div>
  );
}

function Tutorial() {
  const step = useGame((s) => s.tutorialStep);
  const advance = useGameStore((s) => s.advanceTutorial);
  const lines = tList('hr.tutorial');
  // Steps 2 and 3 wait for an action (tap a generator, hire); the rest are tap-to-continue.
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
  const visibleTiers = useGame((s) => visibleTierCount(s, dept));
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [dept]);

  return (
    <div className="screen carpet">
      <TopBar />
      <OkrStrip />
      <DeptBar />
      {/* Stays put while the roles scroll under it. */}
      <Controls />
      <div ref={scroller} className="scroll">
        <Tutorial />
        {unlocked ? (
          <>
            <section style={{ padding: '14px 10px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
              {Array.from({ length: visibleTiers }, (_, i) => (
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
