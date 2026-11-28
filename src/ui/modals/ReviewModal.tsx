import { useState } from 'react';
import { BALANCE } from '../../content/balance';
import { DEPARTMENTS, DEPT_IDS } from '../../content/departments';
import { RANKS } from '../../content/ranks';
import { t } from '../../content/strings/i18n';
import { formatDuration } from '../../engine/format';
import { canJobHop, isTopRank, jobHopEndorsements } from '../../engine/rank';
import { useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, Modal, OutlinedText } from '../components/basics';
import { deptName, genName, rankName } from '../helpers';

const chip = (text: string, bg: string, color: string) => (
  <span key={text} style={{ background: bg, color, border: '2px solid var(--outline)', borderRadius: 999, padding: '4px 10px', font: '900 13px var(--font-body)', textShadow: 'none', letterSpacing: 0 }}>
    {text}
  </span>
);

/** Annual Performance Review (mockup 06, cartoon style). */
export function ReviewModal() {
  const rank = useGame((s) => s.rank);
  const ready = useGame((s) => s.reviewReady);
  const minutes = useGame((s) => Math.max(1, s.time - s.life.rankStartTime));
  const hop = useGame((s) => jobHopEndorsements(s));
  const canHop = useGame((s) => canJobHop(s));
  const accept = useGameStore((s) => s.acceptPromotion);
  const openModal = useGameStore((s) => s.openModal);
  const toast = useGameStore((s) => s.toast);
  const [shared, setShared] = useState(false);
  const close = () => openModal(null);
  const top = isTopRank(rank);
  const next = Math.min(rank + 1, RANKS.length - 1);
  const r = RANKS[next];
  const fb = t(`feedback.${RANKS[rank].feedbackKey}`);
  const newDepts = DEPT_IDS.filter((d) => DEPARTMENTS[d].unlockRank === next);
  const newTiers = DEPT_IDS.flatMap((d) => DEPARTMENTS[d].tiers.map((tier, i) => ({ d, i, tier }))).filter((x) => x.tier.unlockRank === next && x.tier.unlockRank > 0);
  const assistantNew = next === BALANCE.assistantUnlockRank;
  const post = top ? t('review.postTop', { company: t('app.company') }) : t('review.post', { time: formatDuration(minutes).toLowerCase(), rank: rankName(next) });

  const share = async () => {
    try {
      await navigator.clipboard?.writeText(post);
    } catch {
      /* clipboard blocked: still show the joke */
    }
    setShared(true);
    toast(t('review.shared'));
  };

  if (!ready) {
    return (
      <Modal title={t('review.kicker')} onClose={close} headBg="var(--gold)">
        <div style={{ font: '800 15px var(--font-body)' }}>{t('review.notReady')}</div>
        <ChunkyButton onClick={close}>{t('common.ok')}</ChunkyButton>
      </Modal>
    );
  }

  return (
    <Modal
      onClose={close}
      headBg="var(--gold)"
      kicker={<div style={{ font: '900 12px var(--font-body)', letterSpacing: '0.1em', color: 'var(--outline)' }}>{t('review.kicker')}</div>}
      title={
        <>
          <div style={{ fontSize: 28 }}>{top ? t('review.titleTop') : t('review.title')}</div>
          {!top && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              {chip(rankName(rank), '#D9A52E', 'var(--outline)')}
              <span style={{ fontSize: 20 }}>→</span>
              {chip(rankName(next), 'var(--outline)', '#fff')}
            </div>
          )}
        </>
      }
    >
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <div className="card-white">
          <div style={{ font: '900 11px var(--font-body)', letterSpacing: '0.1em', color: '#6B7280' }}>{t('review.rating')}</div>
          <div style={{ font: '900 16px var(--font-body)' }}>{t('review.ratingValue')}</div>
        </div>
        <div className="card-white">
          <div style={{ font: '900 11px var(--font-body)', letterSpacing: '0.1em', color: '#6B7280' }}>{t('review.raise')}</div>
          <div style={{ font: '900 16px var(--font-body)' }}>
            {t('review.raiseValue')} <span style={{ font: '700 12px var(--font-body)', color: '#6B7280' }}>{t('review.inflation')}</span>
          </div>
        </div>
      </div>
      <div className="card-white" style={{ font: '700 14px/1.4 var(--font-body)' }}>
        <div style={{ fontWeight: 900, marginBottom: 2 }}>{t('review.feedback')}</div>
        <div>
          <b>{t('review.strengths')}</b> {fb}
        </div>
        <div>
          <b>{t('review.grow')}</b> {fb}
        </div>
      </div>
      {!top && (
        <div>
          <OutlinedText size={18}>{t('review.rewards')}</OutlinedText>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
            {newDepts.map((d) => chip(t('review.newDept', { dept: deptName(d) }), '#CCFBF1', '#0F5E57'))}
            {newTiers.map((x) => chip(t('review.newTier', { name: genName(x.d, x.i) }), '#CCFBF1', '#0F5E57'))}
            {assistantNew && chip(t('office.assistant', { s: BALANCE.assistantBaseIntervalSec }), '#CCFBF1', '#0F5E57')}
            {r.promoPacks > 0 && chip(t(r.promoPacks > 1 ? 'okr.rewardPacksPlural' : 'okr.rewardPacks', { n: r.promoPacks }), '#EDE9FE', '#5B21B6')}
            {r.promoInsights > 0 && chip(t('okr.rewardInsights', { n: r.promoInsights }), '#FFEDD5', '#9A3412')}
            {r.promoStockOptions > 0 && chip(t('okr.rewardSO', { n: r.promoStockOptions }), '#FEF3C7', '#92400E')}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, font: '700 13px/1.35 var(--font-body)', color: 'var(--text-soft)' }}>
            <span aria-hidden="true">ⓘ</span>
            <span>{t('review.warning')}</span>
          </div>
        </div>
      )}
      <div className="card-white">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <span style={{ width: 40, height: 40, borderRadius: 999, background: 'var(--outline)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '900 12px var(--font-body)' }}>
            YOU
          </span>
          <div>
            <div style={{ font: '900 15px var(--font-body)' }}>{t('review.postTitle')}</div>
            <div style={{ font: '700 12px var(--font-body)', color: '#6B7280' }}>{t('review.postMeta')}</div>
          </div>
        </div>
        <div style={{ font: '700 14px/1.4 var(--font-body)' }}>{post}</div>
      </div>
      {!top && (
        <ChunkyButton tone="green" onClick={accept} style={{ width: '100%', minHeight: 54 }} size={20}>
          {t('review.accept')}
        </ChunkyButton>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <ChunkyButton tone="blue" onClick={() => void share()} size={15}>
          {shared ? '✔ ' : ''}
          {t('review.share')}
        </ChunkyButton>
        <ChunkyButton tone={canHop ? 'red' : 'grey'} onClick={() => openModal({ type: 'jobhop' })} size={15} style={{ flexDirection: 'column', gap: 0 }}>
          <span>{t('review.jobHop')}</span>
          <span style={{ fontSize: 12 }}>{canHop ? t('review.jobHopGain', { n: hop }) : t('review.jobHopLocked', { rank: rankName(BALANCE.jobHopMinRank) })}</span>
        </ChunkyButton>
      </div>
    </Modal>
  );
}

export function JobHopModal() {
  const can = useGame((s) => canJobHop(s));
  const gain = useGame((s) => jobHopEndorsements(s));
  const current = useGame((s) => s.endorsements);
  const doJobHop = useGameStore((s) => s.doJobHop);
  const openModal = useGameStore((s) => s.openModal);
  const close = () => openModal(null);
  const pct = BALANCE.endorsementPct;
  return (
    <Modal title={t('jobHop.title')} onClose={close} headBg="var(--red)">
      {can ? (
        <>
          <div style={{ font: '800 15px/1.4 var(--font-body)' }}>{t('jobHop.body')}</div>
          <div className="card-white" style={{ font: '800 14px/1.4 var(--font-body)' }}>
            {t('jobHop.joke', { pct: gain * pct })}
          </div>
          <div style={{ font: '900 15px var(--font-body)', color: 'var(--gold)' }}>{t('jobHop.gain', { n: gain, pct: gain * pct })}</div>
          <div style={{ font: '800 13px var(--font-body)', color: 'var(--text-soft)' }}>{t('jobHop.total', { n: current + gain, pct: (current + gain) * pct })}</div>
          <ChunkyButton tone="red" onClick={doJobHop} disabled={gain <= 0} style={{ width: '100%' }}>
            {t('jobHop.confirm')}
          </ChunkyButton>
          <ChunkyButton tone="dark" onClick={close} style={{ width: '100%' }}>
            {t('jobHop.cancel')}
          </ChunkyButton>
        </>
      ) : (
        <>
          <div style={{ font: '800 15px/1.4 var(--font-body)' }}>{t('jobHop.lockedBody', { rank: rankName(BALANCE.jobHopMinRank) })}</div>
          <ChunkyButton onClick={close}>{t('common.ok')}</ChunkyButton>
        </>
      )}
    </Modal>
  );
}
