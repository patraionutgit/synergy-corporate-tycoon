import { useState } from 'react';
import { CardsIcon, CloseIcon, InsightIcon, StockIcon } from '../../assets/icons';
import { CVS, type CvKind } from '../../content/cvs';
import { DEPT_IDS, type DeptId } from '../../content/departments';
import { t } from '../../content/strings/i18n';
import { collectionBonus, collectionFound, collectionSize, nextCollectionStep } from '../../engine/collections';
import { cvCardsNeeded, cvState, cvUnlockYear, isCvAvailable, isCvFound, upgradableCvCount } from '../../engine/cvs';
import { formatNumber } from '../../engine/format';
import { useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, CurrencyPill, OutlinedText } from '../components/basics';
import { CvCard } from '../components/CvCard';
import { cvName, deptName, resName } from '../helpers';

function CvSlot({ id }: { id: string }) {
  const level = useGame((s) => cvState(s, id).level);
  const cards = useGame((s) => cvState(s, id).cards);
  const openModal = useGameStore((s) => s.openModal);
  return <CvCard id={id} level={level} cards={cards} need={cvCardsNeeded(level)} onClick={() => openModal({ type: 'cv', id })} />;
}

const KIND_ORDER = { manager: 0, vision: 1, luck: 2, crit: 3, employee: 4 };

/** A CV you have never found: dark silhouette, the year it starts dropping. */
function NotFoundSlot({ id }: { id: string }) {
  const year = cvUnlockYear(id);
  const canDrop = useGame((s) => isCvAvailable(s, id));
  const openModal = useGameStore((s) => s.openModal);
  return (
    <button
      type="button"
      onClick={() => openModal({ type: 'cv', id })}
      aria-label={`${cvName(id)}: ${canDrop ? t('cv.notFoundYet') : t('cv.yearBadge', { n: year })}`}
      style={{ background: 'none', border: 0, padding: 0, minWidth: 0, width: '100%', display: 'flex', flexDirection: 'column', gap: 4 }}
    >
      <div style={{ width: '100%', background: 'rgba(27,29,34,0.45)', border: '4px dashed rgba(27,29,34,0.6)', borderRadius: 8, height: 118, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
        <span className="ol" style={{ fontSize: 34, color: 'rgba(255,255,255,0.75)' }}>?</span>
        <span className="ol ol-sm" style={{ fontSize: 12, color: canDrop ? 'var(--green)' : 'var(--text-soft)' }}>
          {canDrop ? t('cv.canDrop') : t('cv.yearBadge', { n: year })}
        </span>
      </div>
      <span style={{ font: '900 9px var(--font-body)', color: 'var(--outline)', textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {cvName(id).toUpperCase()}
      </span>
    </button>
  );
}

const isFound = isCvFound;

/** A department's CV collection: progress and the permanent production bonus it gives. */
function CollectionBar({ dept }: { dept: DeptId }) {
  const found = useGame((s) => collectionFound(s, dept));
  const bonus = useGame((s) => collectionBonus(s, dept));
  const next = useGame((s) => JSON.stringify(nextCollectionStep(s, dept)));
  const total = collectionSize(dept);
  const step = JSON.parse(next) as { found: number; bonus: number } | null;
  const target = step?.found ?? total;
  return (
    <div className="card-white" style={{ marginBottom: 16, padding: '6px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', font: '900 12px var(--font-body)', color: 'var(--outline)' }}>
        <span>{t('collection.progress', { found, total })}</span>
        <span style={{ color: bonus > 0 ? '#3E9B2F' : 'var(--text-soft)' }}>
          {bonus > 0 ? t('collection.bonus', { pct: Math.round(bonus * 100), res: resName(dept) }) : ''}
        </span>
      </div>
      <div style={{ height: 12, borderRadius: 999, border: '2px solid var(--outline)', background: '#D7DCE4', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${Math.min(100, (found / target) * 100)}%`, background: step ? 'var(--blue)' : 'var(--green)' }} />
      </div>
      <div style={{ font: '800 11px var(--font-body)', color: 'var(--text-soft)' }}>
        {step ? t('collection.next', { need: step.found, pct: Math.round(step.bonus * 100) }) : t('collection.complete')}
      </div>
    </div>
  );
}

function DeptSection({ dept, filter, found }: { dept: DeptId; filter: CvKind | 'all'; found: boolean }) {
  const ids = useGame((s) => CVS.filter((c) => c.dept === dept && isFound(s, c.id) === found).map((c) => c.id).join(','));
  const list = CVS.filter((c) => ids.split(',').includes(c.id) && (filter === 'all' || c.kind === filter)).sort(
    (a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || (a.tier ?? 0) - (b.tier ?? 0),
  );
  if (!list.length) return null;
  return (
    <section style={{ padding: '6px 12px 4px' }}>
      <OutlinedText size={16} style={{ display: 'block', marginBottom: found ? 6 : 14, opacity: found ? 1 : 0.8 }}>
        {deptName(dept).toUpperCase()}
      </OutlinedText>
      {found && <CollectionBar dept={dept} />}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', columnGap: 10, rowGap: 18 }}>
        {list.map((c) => (found ? <CvSlot key={c.id} id={c.id} /> : <NotFoundSlot key={c.id} id={c.id} />))}
      </div>
    </section>
  );
}

function GroupTitle({ text, count }: { text: string; count: string }) {
  return (
    <div style={{ margin: '14px 12px 4px', padding: '6px 12px', background: 'var(--outline)', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span className="ol" style={{ fontSize: 20 }}>{text}</span>
      <span className="ol" style={{ fontSize: 16, color: 'var(--gold)' }}>{count}</span>
    </div>
  );
}

/** CV directory (replaces the coworker cork board). */
export function CoworkersScreen() {
  const [filter, setFilter] = useState<CvKind | 'all'>('all');
  const upgradable = useGame((s) => upgradableCvCount(s));
  const foundCount = useGame((s) => CVS.filter((c) => isFound(s, c.id)).length);
  const insights = useGame((s) => formatNumber(s.insights, s.settings.notation));
  const so = useGame((s) => formatNumber(s.stockOptions, s.settings.notation));
  const packs = useGame((s) => s.packs);
  const setScreen = useGameStore((s) => s.setScreen);
  const openModal = useGameStore((s) => s.openModal);
  const order: (CvKind | 'all')[] = ['all', 'employee', 'manager', 'vision', 'luck', 'crit'];
  const cycleFilter = () => setFilter((f) => order[(order.indexOf(f) + 1) % order.length]);
  const filterLabel = t({ all: 'cv.filterAll', employee: 'cv.filterEmployee', manager: 'cv.filterManager', vision: 'cv.filterVision', luck: 'cv.filterLuck', crit: 'cv.filterCrit' }[filter]);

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
        <GroupTitle text={t('cv.found')} count={`${foundCount} / ${CVS.length}`} />
        {foundCount === 0 && <div style={{ margin: '8px 16px', font: '800 14px var(--font-body)', color: 'var(--outline)' }}>{t('cv.directoryEmpty')}</div>}
        {DEPT_IDS.map((d) => (
          <DeptSection key={d} dept={d} filter={filter} found />
        ))}
        <GroupTitle text={t('cv.notFound')} count={String(CVS.length - foundCount)} />
        {DEPT_IDS.map((d) => (
          <DeptSection key={`nf-${d}`} dept={d} filter={filter} found={false} />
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
