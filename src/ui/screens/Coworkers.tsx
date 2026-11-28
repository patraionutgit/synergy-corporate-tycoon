import { useState } from 'react';
import { CardsIcon, CloseIcon, InsightIcon, StockIcon } from '../../assets/icons';
import { CVS, type CvKind } from '../../content/cvs';
import { DEPT_IDS, type DeptId } from '../../content/departments';
import { t } from '../../content/strings/i18n';
import { cvCardsNeeded, cvState, droppableCvs, upgradableCvCount } from '../../engine/cvs';
import { formatNumber } from '../../engine/format';
import { useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, CurrencyPill, OutlinedText } from '../components/basics';
import { CvCard } from '../components/CvCard';
import { deptName } from '../helpers';

function CvSlot({ id }: { id: string }) {
  const level = useGame((s) => cvState(s, id).level);
  const cards = useGame((s) => cvState(s, id).cards);
  const openModal = useGameStore((s) => s.openModal);
  return <CvCard id={id} level={level} cards={cards} need={cvCardsNeeded(level)} onClick={() => openModal({ type: 'cv', id })} />;
}

function DeptSection({ dept, filter }: { dept: DeptId; filter: CvKind | 'all' }) {
  const available = useGame((s) => droppableCvs(s).map((c) => c.id).join(','));
  const order = { manager: 0, vision: 1, employee: 2 };
  const list = CVS.filter((c) => c.dept === dept && available.split(',').includes(c.id) && (filter === 'all' || c.kind === filter)).sort(
    (a, b) => order[a.kind] - order[b.kind],
  );
  if (!list.length) return null;
  return (
    <section style={{ padding: '6px 12px 4px' }}>
      <OutlinedText size={18} style={{ display: 'block', marginBottom: 14 }}>
        {deptName(dept).toUpperCase()}
      </OutlinedText>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', columnGap: 10, rowGap: 18 }}>
        {list.map((c) => (
          <CvSlot key={c.id} id={c.id} />
        ))}
      </div>
    </section>
  );
}

/** CV directory (replaces the coworker cork board). */
export function CoworkersScreen() {
  const [filter, setFilter] = useState<CvKind | 'all'>('all');
  const upgradable = useGame((s) => upgradableCvCount(s));
  const insights = useGame((s) => formatNumber(s.insights, s.settings.notation));
  const so = useGame((s) => formatNumber(s.stockOptions, s.settings.notation));
  const packs = useGame((s) => s.packs);
  const setScreen = useGameStore((s) => s.setScreen);
  const openModal = useGameStore((s) => s.openModal);
  const cycleFilter = () => setFilter((f) => (f === 'all' ? 'employee' : f === 'employee' ? 'manager' : f === 'manager' ? 'vision' : 'all'));
  const filterLabel = t(filter === 'all' ? 'cv.filterAll' : filter === 'employee' ? 'cv.filterEmployee' : filter === 'manager' ? 'cv.filterManager' : 'cv.filterVision');

  return (
    <div className="screen cork">
      <header style={{ background: 'var(--topbar)', borderBottom: '4px solid var(--topbar-dark)', padding: 'calc(18px + var(--safe-top)) 10px 12px', display: 'flex', gap: 6, alignItems: 'center' }}>
        <CurrencyPill icon={<CardsIcon />} value={String(upgradable)} color="var(--green)" label={t('cv.upgrade', { n: '' })} style={{ flex: 0.6, height: 36 }} />
        <CurrencyPill icon={<InsightIcon size={18} />} value={insights} color="var(--insight)" plusColor="var(--blue)" onPlus={() => setScreen('okrs')} label={t('currency.insights')} style={{ flex: 1, height: 36 }} />
        <CurrencyPill icon={<StockIcon />} value={so} color="var(--stock)" plusColor="var(--gold)" onPlus={() => setScreen('shop')} label={t('currency.stockOptions')} style={{ flex: 0.8, height: 36 }} />
        <ChunkyButton tone="dark" size={13} onClick={cycleFilter} style={{ height: 40, minHeight: 40, padding: '0 8px', ['--c' as string]: 'var(--slate-hi)', ['--cs' as string]: '#4A4F5A' }}>
          {filterLabel}
        </ChunkyButton>
      </header>

      <div style={{ position: 'relative', height: 54, marginTop: 6, flexShrink: 0 }}>
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 10,
            right: 54,
            height: 40,
            background: 'var(--manila)',
            border: '4px solid var(--outline)',
            borderLeft: 0,
            borderRadius: '0 10px 0 0',
            boxShadow: 'inset 0 -5px 0 var(--manila-shade)',
            display: 'flex',
            alignItems: 'center',
            paddingLeft: 14,
          }}
        >
          <span className="ol" style={{ fontSize: 22 }}>
            {t('coworkers.title')}
          </span>
        </div>
        <div style={{ position: 'absolute', left: '49%', top: 0, width: 70, height: 16, background: 'var(--manila)', border: '4px solid var(--outline)', borderBottom: 0, borderRadius: '8px 8px 0 0' }} />
        <ChunkyButton tone="red" onClick={() => setScreen('office')} ariaLabel={t('coworkers.close')} style={{ position: 'absolute', right: 8, top: 8, width: 42, height: 42, minHeight: 42, padding: 0 }}>
          <CloseIcon />
        </ChunkyButton>
      </div>

      <div className="scroll" style={{ paddingBottom: 'calc(var(--tabbar-h) + var(--safe-bottom) + 84px)' }}>
        {DEPT_IDS.map((d) => (
          <DeptSection key={d} dept={d} filter={filter} />
        ))}
      </div>

      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 'calc(var(--tabbar-h) + var(--safe-bottom))',
          padding: '8px 10px',
          display: 'flex',
          gap: 8,
          background: 'linear-gradient(transparent, rgba(27,29,34,0.55) 40%)',
          zIndex: 5,
        }}
      >
        <ChunkyButton tone="purple" onClick={() => openModal({ type: 'recruit' })} style={{ flex: 1, minHeight: 52 }} className={packs > 0 ? 'glow' : ''}>
          {t('coworkers.recruit')}
          {packs > 0 && (
            <span className="badge ol ol-sm" style={{ position: 'static', background: 'var(--green)' }}>
              {packs}
            </span>
          )}
        </ChunkyButton>
        <ChunkyButton tone="blue" onClick={() => openModal({ type: 'headhunt' })} style={{ flex: 1, minHeight: 52 }}>
          {t('coworkers.headhunt')}
        </ChunkyButton>
      </div>
    </div>
  );
}
