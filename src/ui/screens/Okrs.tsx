import { useMemo } from 'react';
import { okrTarget, type OkrConfig } from '../../content/okrs';
import { t, tList } from '../../content/strings/i18n';
import { formatNumber } from '../../engine/format';
import { dmin } from '../../engine/decimal';
import { activeOkrs, okrCount, okrProgress, okrRatio, rankOkrs, upcomingOkrs } from '../../engine/okrs';
import { isTopRank } from '../../engine/rank';
import { useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, OutlinedText, SegmentedBar, SpeechBubble } from '../components/basics';
import { okrTitle, rankName } from '../helpers';
import { Folder } from '../components/Folder';
import { OkrIcon } from '../components/OkrIcon';

function ActiveOkr({ okr }: { okr: OkrConfig }) {
  const title = useGame((s) => okrTitle(okr, s.settings.notation));
  const done = useGame((s) => s.okrDone.includes(okr.id));
  const ratio = useGame((s) => okrRatio(s, okr));
  const prog = useGame((s) => {
    const target = okrTarget(okr.goal);
    return `${formatNumber(dmin(okrProgress(s, okr), target), s.settings.notation)} / ${formatNumber(target, s.settings.notation)}`;
  });
  const claim = useGameStore((s) => s.claim);
  const folder = useGame((s) => s.folders[okr.id] ?? 'normal');
  return (
    <div
      className="panel"
      style={{
        padding: '10px 12px',
        borderColor: done ? 'var(--outline)' : 'var(--panel-border)',
        background: done ? 'var(--panel-hi)' : 'var(--panel)',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <OkrIcon goal={okr.goal} size={32} />
          <span style={{ font: '900 16px/1.2 var(--font-body)' }}>{title}</span>
        </span>
        {done ? (
          <span className="ol ol-sm" style={{ background: 'var(--green)', border: '2px solid var(--outline)', borderRadius: 999, fontSize: 13, padding: '1px 8px' }}>
            {t('okr.done')}
          </span>
        ) : (
          <span className="ol ol-sm" style={{ fontSize: 14, color: 'var(--text-soft)', whiteSpace: 'nowrap' }}>
            {prog}
          </span>
        )}
      </div>
      {!done && (
        <div style={{ height: 14, border: '3px solid var(--outline)', borderRadius: 999, background: 'var(--panel-border)', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${ratio * 100}%`, background: 'var(--gold)' }} />
        </div>
      )}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ font: '800 13px var(--font-body)', color: folder === 'gold' && done ? 'var(--gold)' : 'var(--text-soft)' }}>
          {done ? t(folder === 'gold' ? 'okr.folderGold' : 'okr.folderNormal') : t('okr.folderReward')}
        </span>
        {done && (
          <button type="button" className="bounce" onClick={() => claim(okr.id)} aria-label={t('okr.openFolder')} style={{ background: 'none', border: 0, padding: 0 }}>
            <Folder kind={folder} width={58} />
          </button>
        )}
      </div>
    </div>
  );
}

export function OkrsScreen() {
  const rank = useGame((s) => s.rank);
  const active = useGame((s) => activeOkrs(s).map((o) => o.id).join(','));
  const upcomingIds = useGame((s) => upcomingOkrs(s).map((o) => o.id).join(','));
  const claimed = useGame((s) => okrCount(s).claimed);
  const total = useGame((s) => okrCount(s).required);
  const reviewReady = useGame((s) => s.reviewReady);
  const years = useGame((s) => s.years);
  const openModal = useGameStore((s) => s.openModal);
  const notation = useGame((s) => s.settings.notation);
  const all = useGame((s) => rankOkrs(s));
  const activeList = all.filter((o) => active.split(',').includes(o.id));
  const upcoming = all.filter((o) => upcomingIds.split(',').includes(o.id));
  const tip = useMemo(() => {
    const tips = tList('hr.tips');
    return tips[(rank + claimed) % tips.length];
  }, [rank, claimed]);
  const top = isTopRank(rank);

  return (
    <div className="screen carpet">
      <header style={{ background: 'var(--topbar)', borderBottom: '4px solid var(--topbar-dark)', padding: 'calc(16px + var(--safe-top)) 14px 12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 8 }}>
          <div>
            <div style={{ font: '800 12px var(--font-body)', letterSpacing: '0.12em', color: 'var(--text-soft)' }}>
              {t('okr.screenKicker', { q: years })}
            </div>
            <OutlinedText size={26}>{top ? t('okr.top') : t('okr.roadTo', { rank: rankName(rank + 1) })}</OutlinedText>
          </div>
          <OutlinedText size={26} color="var(--gold)">
            {claimed}
            <span style={{ fontSize: 18 }}> / {total}</span>
          </OutlinedText>
        </div>
        <div style={{ display: 'flex', marginTop: 10 }}>
          <SegmentedBar done={claimed} total={total} label={t('review.progress', { done: claimed, total })} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, font: '800 13px var(--font-body)', color: 'var(--text-soft)' }}>
          <span>{rankName(rank)} · {t('office.year', { n: years })}</span>
          {!top && <span>{t('okr.next', { rank: rankName(rank + 1) })}</span>}
        </div>
      </header>
      <div className="scroll" style={{ padding: '14px 12px calc(var(--tabbar-h) + var(--safe-bottom) + 16px)' }}>
        <SpeechBubble name={t('hr.name')}>{reviewReady ? t('okr.allDone') : tip}</SpeechBubble>
        {reviewReady && (
          <ChunkyButton tone="gold" className="glow" onClick={() => openModal({ type: 'review' })} style={{ width: '100%', marginTop: 14, minHeight: 54 }}>
            {t('okr.openReview')}
          </ChunkyButton>
        )}
        {activeList.length > 0 && (
          <>
            <OutlinedText size={20} style={{ display: 'block', margin: '18px 0 8px' }}>
              {t('okr.active')}
            </OutlinedText>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {activeList.map((o) => (
                <ActiveOkr key={o.id} okr={o} />
              ))}
            </div>
          </>
        )}
        {upcoming.length > 0 && (
          <>
            <OutlinedText size={20} style={{ display: 'block', margin: '18px 0 8px' }}>
              {t('okr.upcoming')}
            </OutlinedText>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {upcoming.map((o, i) => (
                <div
                  key={o.id}
                  style={{
                    border: '3px dashed rgba(220,230,245,0.45)',
                    borderRadius: 12,
                    padding: '8px 12px',
                    display: 'flex',
                    gap: 10,
                    alignItems: 'center',
                    background: 'rgba(27,42,71,0.55)',
                  }}
                >
                  <OkrIcon goal={o.goal} size={26} />
                  <svg width="22" height="24" viewBox="0 0 22 24" aria-hidden="true" style={{ display: 'none' }}>
                    <rect x="3" y="10" width="16" height="12" rx="2" fill="none" stroke="#DCE6F5" strokeWidth="2.5" />
                    <path d="M7 10 V7 a4 4 0 0 1 8 0 V10" fill="none" stroke="#DCE6F5" strokeWidth="2.5" />
                  </svg>
                  <div>
                    <div style={{ font: '900 15px var(--font-body)', color: 'var(--text-soft)' }}>{okrTitle(o, notation)}</div>
                    <div style={{ font: '700 12px var(--font-body)', color: '#9FB7D9' }}>
                      {i === 0 ? t('okr.unlocksAfterOne') : t('okr.unlocksAfter', { n: i + 1 })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
