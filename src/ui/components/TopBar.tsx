import { InsightIcon, StockIcon, VisIcon } from '../../assets/icons';
import { okrRatio } from '../../engine/okrs';
import { activeOkrs, kpiFolder, okrCount } from '../../engine/okrs';
import { formatNumber } from '../../engine/format';
import { t } from '../../content/strings/i18n';
import { getMods, useGame, useGameStore } from '../../store/gameStore';
import { visPerSec } from '../../engine/vision';
import { okrTitle, rankShort } from '../helpers';
import { okrProgress } from '../../engine/okrs';
import { okrTarget } from '../../content/okrs';
import { CurrencyPill, SegmentedBar } from './basics';
import { PLAYER_PORTRAIT, Portrait } from './Portrait';
import { useDebugHold } from '../debug';
import { OkrIcon } from './OkrIcon';
import { Folder } from './Folder';

export function TopBar() {
  const notation = useGame((s) => s.settings.notation);
  const vis = useGame((s) => formatNumber(s.vis, s.settings.notation));
  const visRate = useGame((s) => formatNumber(visPerSec(s, getMods()), s.settings.notation));
  const insights = useGame((s) => formatNumber(s.insights, s.settings.notation));
  const so = useGame((s) => formatNumber(s.stockOptions, s.settings.notation));
  const rank = useGame((s) => s.rank);
  const claimed = useGame((s) => okrCount(s).claimed);
  const total = useGame((s) => okrCount(s).required);
  const years = useGame((s) => s.years);
  const reviewReady = useGame((s) => s.reviewReady);
  const lowMorale = useGame((s) => s.morale < 50);
  const setScreen = useGameStore((s) => s.setScreen);
  const openModal = useGameStore((s) => s.openModal);
  const debug = useDebugHold(() => setScreen('settings'));
  void notation;

  return (
    <header
      style={{
        background: 'var(--topbar)',
        borderBottom: '4px solid var(--topbar-dark)',
        padding: 'calc(14px + var(--safe-top)) 10px 8px',
        display: 'flex',
        gap: 8,
      }}
    >
      <button
        type="button"
        {...debug.handlers}
        aria-label={t('common.boss')}
        style={{
          width: 74,
          height: 82,
          flexShrink: 0,
          background: '#BFD3EA',
          border: '4px solid var(--outline)',
          borderRadius: 8,
          position: 'relative',
          overflow: 'hidden',
          padding: 0,
        }}
      >
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end' }}>
          <Portrait p={PLAYER_PORTRAIT} height={74} />
        </div>
        {debug.rate > 0 && (
          <span className="ol ol-sm" style={{ position: 'absolute', left: 0, right: 0, bottom: 2, textAlign: 'center', fontSize: 11, color: 'var(--gold)', background: 'rgba(27,29,34,0.75)' }}>
            +{formatNumber(debug.rate)}/s
          </span>
        )}
        {lowMorale && (
          <span
            style={{
              position: 'absolute',
              top: 2,
              right: 2,
              width: 14,
              height: 14,
              borderRadius: 999,
              background: 'var(--red)',
              border: '2px solid var(--outline)',
            }}
          />
        )}
      </button>
      <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr 0.85fr', gap: 6, marginTop: 4, alignItems: 'center' }}>
          <CurrencyPill fill icon={<VisIcon />} value={vis} sub={t('office.visPerSec', { n: visRate })} color="#fff" plusColor="var(--green)" onPlus={() => openModal({ type: 'boost' })} label={t('currency.vis')} />
          <CurrencyPill icon={<InsightIcon />} value={insights} color="var(--insight)" plusColor="var(--blue)" onPlus={() => setScreen('okrs')} label={t('currency.insights')} />
          <CurrencyPill icon={<StockIcon />} value={so} color="var(--stock)" plusColor="var(--gold)" onPlus={() => setScreen('shop')} label={t('currency.stockOptions')} />
        </div>
        <button
          type="button"
          onClick={() => setScreen('okrs')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: 'var(--topbar-dark)',
            border: '3px solid var(--outline)',
            borderRadius: 10,
            padding: '4px 8px',
            minHeight: 34,
          }}
        >
          <span className="ol" style={{ fontSize: 14, whiteSpace: 'nowrap' }}>
            {rankShort(rank)}
          </span>
          <span
            className="ol ol-sm"
            aria-label={t('office.year', { n: years })}
            title={t('office.year', { n: years })}
            style={{ fontSize: 13, background: 'var(--blue)', border: '2px solid var(--outline)', borderRadius: 999, minWidth: 22, height: 22, lineHeight: '17px', padding: '0 5px', textAlign: 'center', flexShrink: 0 }}
          >
            {years}
          </span>
          {reviewReady ? (
            <span
              role="button"
              tabIndex={0}
              className="chunky gold ol glow"
              onClick={(e) => {
                e.stopPropagation();
                openModal({ type: 'review' });
              }}
              style={{ flex: 1, fontSize: 13, padding: '2px 8px', minHeight: 24, whiteSpace: 'nowrap' }}
            >
              {t('okr.acceptPromotion')}
            </span>
          ) : (
            <>
              <SegmentedBar done={claimed} total={total} label={t('review.progress', { done: claimed, total })} />
              <span className="ol" style={{ fontSize: 14, color: 'var(--gold)' }}>
                {claimed}/{total}
              </span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}

function OkrTile({ index }: { index: number }) {
  const okr = useGame((s) => activeOkrs(s)[index]);
  const title = useGame((s) => (okr ? okrTitle(okr, s.settings.notation) : ''));
  const ratio = useGame((s) => (okr ? Math.round(okrRatio(s, okr) * 100) : 0));
  const done = useGame((s) => (okr ? s.okrDone.includes(okr.id) : false));
  const progress = useGame((s) =>
    okr ? `${formatNumber(Math.min(okrProgress(s, okr), okrTarget(okr.goal)), s.settings.notation)} / ${formatNumber(okrTarget(okr.goal), s.settings.notation)}` : '',
  );
  const folder = useGame((s) => (okr ? kpiFolder(s, okr.id) : 'normal'));
  const claim = useGameStore((s) => s.claim);
  const openModal = useGameStore((s) => s.openModal);
  if (!okr) return <div />;
  if (done) {
    return (
      <button
        type="button"
        onClick={() => claim(okr.id)}
        aria-label={t(folder === 'gold' ? 'okr.folderGold' : 'okr.folderNormal')}
        style={{
          background: 'var(--green)',
          border: `3px solid ${folder === 'gold' ? 'var(--gold)' : 'var(--outline)'}`,
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '4px 0',
          minHeight: 56,
        }}
      >
        <span className="bounce" style={{ display: 'block' }}>
          <Folder kind={folder} width={64} />
        </span>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => (done ? claim(okr.id) : openModal({ type: 'kpi', okrId: okr.id }))}
      className={done ? 'glow' : ''}
      style={{
        ['--cs' as string]: 'transparent',
        background: 'var(--slate)',
        border: '3px solid var(--outline)',
        borderRadius: 8,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        padding: 0,
        textAlign: 'left',
        minHeight: 56,
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 4, margin: '4px 4px 4px 3px' }}>
        <span style={{ flexShrink: 0, width: 26, display: 'flex', justifyContent: 'center' }}>
          <OkrIcon goal={okr.goal} size={24} />
        </span>
        <span style={{ font: '800 12px/1.15 var(--font-body)', height: 28, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{title}</span>
      </span>
      <span
        className="ol"
        style={{
          background: done
            ? 'var(--green-shade)'
            : `linear-gradient(90deg, var(--green-shade) ${ratio}%, var(--topbar-dark) ${ratio}%)`,
          textAlign: 'center',
          fontSize: 13,
          padding: '2px 0',
          marginTop: 'auto',
        }}
      >
        {done ? t('okr.claim') : progress}
      </span>
    </button>
  );
}

export function OkrStrip() {
  const reviewReady = useGame((s) => s.reviewReady);
  const openCount = useGame((s) => activeOkrs(s).length);
  const openModal = useGameStore((s) => s.openModal);
  // Review ready: the KPIs still open can be finished; once none are left, the strip offers the review.
  if (reviewReady && openCount === 0) {
    return (
      <div style={{ padding: '8px 10px', background: 'var(--strip)', borderBottom: '4px solid var(--topbar-dark)', zoom: 1.25 }}>
        <button type="button" className="chunky gold ol glow" style={{ width: '100%', fontSize: 18, minHeight: 56 }} onClick={() => openModal({ type: 'review' })}>
          {t('okr.openReview')}
        </button>
      </div>
    );
  }
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        gap: 6,
        padding: '8px 10px',
        background: 'var(--strip)',
        borderBottom: '4px solid var(--topbar-dark)',
        zoom: 1.25, // full size inside the 80 % UI
      }}
    >
      <OkrTile index={0} />
      <OkrTile index={1} />
      <OkrTile index={2} />
    </div>
  );
}
