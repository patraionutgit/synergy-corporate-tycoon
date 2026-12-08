import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { InsightIcon, StockIcon } from '../../assets/icons';
import { BALANCE } from '../../content/balance';
import { CVS, CV_BY_ID } from '../../content/cvs';
import { CRIT_MULT, LUCK_MANAGER } from '../../content/advisors';
import { DEPARTMENTS } from '../../content/departments';
import { t } from '../../content/strings/i18n';
import { canUpgradeCv, cvCardsNeeded, cvDropRates, cvState, cvUnlockYear, cvUpgradeInsights, droppableCvs, headhuntCost, isCvAvailable, type CvDraw } from '../../engine/cvs';
import { formatNumber } from '../../engine/format';
import { useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, LevelUpBurst, Modal } from '../components/basics';
import { CV_STYLE, CvCard } from '../components/CvCard';
import { cvName, deptName, genName } from '../helpers';
import { RewardScreen } from './RewardScreen';
import type { ShopFolder } from '../../engine/advisors';

function useCv(id: string) {
  const level = useGame((s) => cvState(s, id).level);
  const cards = useGame((s) => cvState(s, id).cards);
  return { level, cards, need: cvCardsNeeded(level) };
}

/** Effect of a CV at a level, as text. */
function cvEffect(id: string, level: number): string {
  const cfg = CV_BY_ID[id];
  const mult = Math.pow(2, level - 1);
  if (cfg.kind === 'manager') return t('cv.effectManager', { x: mult, dept: deptName(cfg.dept) });
  if (cfg.kind === 'vision') return t('cv.effectVision', { x: mult, dept: deptName(cfg.dept) });
  if (cfg.kind === 'luck') return t('cv.effectLuck', { pct: luckPct(level), dept: deptName(cfg.dept) });
  if (cfg.kind === 'crit') return t('cv.effectCrit', { x: formatNumber(critX(level)), dept: deptName(cfg.dept) });
  const name = genName(cfg.dept, cfg.tier!);
  const out = cfg.tier === 0 ? t(`dept.${cfg.dept}.resource`) : genName(cfg.dept, cfg.tier! - 1);
  // Each level halves the cycle (whole seconds, min 1 s); the rest goes into the amount.
  const base = BALANCE.cycleSec[cfg.tier!];
  const ideal = base / mult;
  const sec = level <= 1 ? base : Math.min(base, Math.max(1, Math.ceil(ideal - 1e-9)));
  const n = +((DEPARTMENTS[cfg.dept].tiers[cfg.tier!].output * sec) / ideal).toFixed(2);
  return t(sec <= 1 ? 'cv.effectEmployeeSec' : 'cv.effectEmployee', { n, name, out, s: +sec.toFixed(1) });
}

/** Critical strike size with a Crisis Manager CV at this level: x3 × 2^L. */
function critX(level: number): number {
  return CRIT_MULT * Math.pow(2, level);
}

function luckPct(level: number): number {
  return +((LUCK_MANAGER[Math.min(level, LUCK_MANAGER.length) - 1] ?? 0) * 100).toFixed(1);
}

/** What a CV gives at a level, as a short big number: x8, 2.5%. */
function cvGain(id: string, level: number): string {
  const kind = CV_BY_ID[id].kind;
  if (kind === 'luck') return `${luckPct(level)}%`;
  if (kind === 'crit') return `x${formatNumber(critX(level))}`;
  return `x${formatNumber(Math.pow(2, level - 1))}`;
}

function cvGainLabel(id: string): string {
  const cfg = CV_BY_ID[id];
  const dept = deptName(cfg.dept);
  if (cfg.kind === 'employee') return t('cv.gainEmployee', { name: genName(cfg.dept, cfg.tier!) });
  if (cfg.kind === 'manager') return t('cv.gainManager', { dept });
  if (cfg.kind === 'vision') return t('cv.gainVision', { dept });
  if (cfg.kind === 'crit') return t('cv.gainCrit', { dept });
  return t('cv.gainLuck', { dept });
}

/** Full-screen celebration after a CV upgrade: the card pops and the new multiplier slams in. */
function CvLevelUpOverlay({ id, level, onDone }: { id: string; level: number; onDone: () => void }) {
  const [canClose, setCanClose] = useState(false);
  useEffect(() => {
    const a = setTimeout(() => setCanClose(true), 700);
    const b = setTimeout(onDone, 3200);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [onDone]);
  const sparks = ['#F6C343', '#7BD650', '#4AA8F0', '#E58FA6', '#FFFFFF', '#F6C343', '#9E7BEA', '#7FD3F2', '#F6C343', '#FFFFFF', '#7BD650', '#E0402E', '#F6C343', '#4AA8F0', '#FFFFFF', '#7BD650'];
  const root = document.getElementById('root') ?? document.body;
  return createPortal(
    <div className="cvup-overlay" onClick={(e) => { e.stopPropagation(); if (canClose) onDone(); }} role="status">
      <div className="cvup-stage">
        <span className="levelup-rays cvup-rays" aria-hidden="true" />
        {sparks.map((c, i) => (
          <span key={i} className="levelup-spark cvup-spark" aria-hidden="true" style={{ background: c, ['--a' as string]: `${i * 22.5 + 8}deg`, ['--d' as string]: `${120 + (i % 3) * 40}px` }} />
        ))}
        <div className="ol cvup-title">{t('cv.levelUp', { n: level })}</div>
        <div className="cvup-card">
          <CvCard id={id} level={level} cards={0} need={null} showProgress={false} height={150} />
        </div>
        <div className="cvup-gain">
          <span className="ol cvup-old">{cvGain(id, level - 1)}</span>
          <span className="ol cvup-arrow">➜</span>
          <span className="ol cvup-new">{cvGain(id, level)}</span>
        </div>
        <div className="ol ol-sm cvup-label">{cvGainLabel(id)}</div>
        <div className="cvup-hint" style={{ opacity: canClose ? 1 : 0 }}>{t('cv.tapToContinue')}</div>
      </div>
    </div>,
    root,
  );
}

export function CvModal({ id, onClose }: { id: string; onClose?: () => void }) {
  const cfg = CV_BY_ID[id];
  const { level, cards, need } = useCv(id);
  const can = useGame((s) => canUpgradeCv(s, id));
  const insights = useGame((s) => s.insights);
  const upgrade = useGameStore((s) => s.upgradeCv);
  const headhunt = useGameStore((s) => s.headhuntCv);
  const closeModal = useGameStore((s) => () => s.openModal(null));
  const close = onClose ?? closeModal;
  const hh = headhuntCost(id);
  const [burst, setBurst] = useState(0);
  const [celebrate, setCelebrate] = useState(0);
  const upgradeCost = cvUpgradeInsights(level, id);
  const available = useGame((s) => isCvAvailable(s, id));
  const yearsUntil = useGame((s) => Math.max(1, cvUnlockYear(id) - s.years));
  const closeCelebrate = useCallback(() => setCelebrate(0), []);
  return (
    <Modal
      title={cvName(id)}
      onClose={close}
      headBg={CV_STYLE[cfg.kind].frame}
      headColor="var(--outline)"
      kicker={<div style={{ font: '900 12px var(--font-body)', letterSpacing: '0.08em', color: 'var(--outline)' }}>{t(`cv.kind.${cfg.kind}`).toUpperCase()} · {deptName(cfg.dept).toUpperCase()}</div>}
    >
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div style={{ width: 118, flexShrink: 0, paddingTop: 8 }}>
          <LevelUpBurst trigger={burst} text={t('cv.levelUp', { n: level })}>
            <CvCard id={id} level={level} cards={cards} need={need} showProgress={false} />
          </LevelUpBurst>
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="card-white" style={{ padding: '8px 10px', font: '800 14px/1.35 var(--font-body)' }}>
            <div style={{ fontWeight: 900, marginBottom: 2 }}>{t('cv.now')}</div>
            {cvEffect(id, level)}
          </div>
          {need !== null && (
            <div className="card-white" style={{ padding: '8px 10px', font: '800 14px/1.35 var(--font-body)', color: '#1F7A35' }}>
              <div style={{ fontWeight: 900, marginBottom: 2, color: 'var(--outline)' }}>{t('cv.next', { n: level + 1 })}</div>
              {cvEffect(id, level + 1)}
            </div>
          )}
        </div>
      </div>
      <div className="card-white" style={{ padding: '8px 12px', font: 'italic 700 14px/1.4 var(--font-body)', background: '#FFF8E1', textAlign: 'center' }}>
        “{t(`cvQuote.${id}`)}”
      </div>
      <div style={{ font: '800 14px var(--font-body)', textAlign: 'center' }}>
        {need === null ? t('cv.maxed') : t('cv.cards', { have: cards, need })}
      </div>
      {need !== null && (
        <ChunkyButton tone={can ? 'green' : 'grey'} disabled={!can} className={can ? 'glow' : ''} onClick={() => {
            const before = level;
            upgrade(id);
            if (cvState(useGameStore.getState().game, id).level > before) {
              setBurst((b) => b + 1);
              setCelebrate(before + 1);
            }
          }} style={{ minHeight: 56, flexDirection: 'column', gap: 2 }}>
          <span>{t('cv.upgrade', { n: level + 1 })}</span>
          <span style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
            <InsightIcon size={14} /> {t('cv.upgradeCost', { n: upgradeCost ?? 0 })}
          </span>
        </ChunkyButton>
      )}
      {need !== null && cards >= need && insights < (upgradeCost ?? 0) && (
        <div style={{ font: '800 13px var(--font-body)', textAlign: 'center', color: 'var(--insight)' }}>{t('cv.needInsights', { n: upgradeCost ?? 0, have: insights })}</div>
      )}
      {available ? (
        <ChunkyButton tone={insights >= hh ? 'blue' : 'grey'} disabled={insights < hh} onClick={() => headhunt(id)}>
          <InsightIcon size={18} /> {t('cv.headhunt', { n: hh })}
        </ChunkyButton>
      ) : (
        <div style={{ font: '800 14px var(--font-body)', textAlign: 'center', color: 'var(--text-soft)' }}>{t(yearsUntil === 1 ? 'cv.lockedYearOne' : 'cv.lockedYear', { n: yearsUntil })}</div>
      )}
      {celebrate > 0 && <CvLevelUpOverlay key={celebrate} id={id} level={celebrate} onDone={closeCelebrate} />}
    </Modal>
  );
}

function Odds() {
  const rates = useGame((s) => JSON.stringify(cvDropRates(s)));
  const r = JSON.parse(rates) as Record<string, number>;
  return (
    <div className="card-white" style={{ padding: '8px 10px' }}>
      <div style={{ font: '900 13px var(--font-body)', marginBottom: 2 }}>{t('coworkers.oddsTitle')}</div>
      <div style={{ font: '700 13px/1.4 var(--font-body)' }}>{t('cv.odds', { employee: r.employee, manager: r.manager, vision: r.vision, luck: r.luck, crit: r.crit })}</div>
      <div style={{ font: '700 13px/1.4 var(--font-body)', marginTop: 4 }}>{t('cv.goldNote')}</div>
    </div>
  );
}

export function RecruitModal() {
  const packs = useGame((s) => s.packs);
  const so = useGame((s) => s.stockOptions);
  const recruit = useGameStore((s) => s.recruit);
  const close = useGameStore((s) => () => s.openModal(null));
  const canPaid = so >= BALANCE.packStockOptionCost;
  return (
    <Modal title={t('coworkers.packTitle')} onClose={close} headBg="#9E7BEA">
      <div style={{ font: '800 14px var(--font-body)' }}>{t('cv.packBody', { n: BALANCE.packSize })}</div>
      <Odds />
      {packs > 0 ? (
        <ChunkyButton tone="purple" className="glow" onClick={recruit} style={{ minHeight: 54 }}>
          {t('coworkers.openFree', { n: packs })}
        </ChunkyButton>
      ) : (
        <>
          <div style={{ font: '800 13px var(--font-body)', color: 'var(--text-soft)' }}>{t('coworkers.noPacks')}</div>
          <ChunkyButton tone={canPaid ? 'gold' : 'grey'} disabled={!canPaid} onClick={recruit}>
            <StockIcon /> {t('coworkers.openPaid', { n: BALANCE.packStockOptionCost })}
          </ChunkyButton>
        </>
      )}
    </Modal>
  );
}

/** CVs sliding out one by one (packs and OKR letters). */
export function CvReveal({ draws }: { draws: CvDraw[] }) {
  const [shown, setShown] = useState(0);
  const levels = useGame((s) => draws.map((d) => cvState(s, d.id).level).join(','));
  const lv = levels.split(',').map(Number);
  useEffect(() => {
    if (shown >= draws.length) return;
    const id = setTimeout(() => setShown((n) => n + 1), 200);
    return () => clearTimeout(id);
  }, [shown, draws.length]);
  const cols = Math.min(3, draws.length);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 10, rowGap: 14, maxWidth: cols === 1 ? 130 : undefined, margin: '0 auto', width: '100%' }}>
      {draws.map((d, i) => (
        <div
          key={i}
          style={{
            paddingTop: 8,
            transition: 'transform 0.35s cubic-bezier(0.2, 1.4, 0.4, 1), opacity 0.25s',
            transform: i < shown ? 'translateY(0) rotate(0)' : 'translateY(60px) rotate(-8deg)',
            opacity: i < shown ? 1 : 0,
          }}
        >
          <CvCard id={d.id} level={lv[i]} cards={d.cards} need={cvCardsNeeded(lv[i])} showProgress={false} height={84} />
          <div className="ol ol-sm" style={{ textAlign: 'center', fontSize: 13, marginTop: 4, color: 'var(--insight)' }}>
            {t('cv.cardCount', { n: d.cards })}
          </div>
        </div>
      ))}
    </div>
  );
}

export function PackModal({ draws }: { draws: CvDraw[] }) {
  const close = useGameStore((s) => s.closeModal);
  const [opened, setOpened] = useState(false);
  return (
    <RewardScreen
      kicker={t('coworkers.packTitle')}
      subtitle={t('cv.packBody', { n: draws.length })}
      draws={draws}
      opened={opened}
      onOpen={() => setOpened(true)}
      onClose={close}
    />
  );
}

export function ShopFolderModal({ folder }: { folder: ShopFolder }) {
  const close = useGameStore((s) => s.closeModal);
  const [opened, setOpened] = useState(false);
  return (
    <RewardScreen
      kicker={t(`shop.folder.${folder.kind}`)}
      folder={folder.kind}
      draws={folder.cvs}
      insights={folder.insights}
      advisors={folder.advisors}
      opened={opened}
      onOpen={() => setOpened(true)}
      onClose={close}
    />
  );
}

export function HeadhuntModal() {
  const insights = useGame((s) => s.insights);
  const available = useGame((s) => droppableCvs(s).map((c) => c.id).join(','));
  const openModal = useGameStore((s) => s.openModal);
  const close = () => openModal(null);
  const ids = CVS.filter((c) => available.split(',').includes(c.id));
  return (
    <Modal title={t('coworkers.headhuntTitle')} onClose={close} headBg="var(--blue)">
      <div style={{ font: '800 14px var(--font-body)' }}>{t('cv.headhuntBody')}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {ids.map((c) => {
          const cost = headhuntCost(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => openModal({ type: 'cv', id: c.id })}
              className="card-white"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderLeft: `10px solid ${CV_STYLE[c.kind].frame}`, minHeight: 44 }}
            >
              <span style={{ font: '900 14px var(--font-body)', textAlign: 'left' }}>{cvName(c.id)}</span>
              <span style={{ font: '900 14px var(--font-body)', color: insights >= cost ? '#2F8BD6' : '#9AA3B2', display: 'flex', gap: 4, alignItems: 'center', whiteSpace: 'nowrap' }}>
                <InsightIcon size={14} /> {cost}
              </span>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
