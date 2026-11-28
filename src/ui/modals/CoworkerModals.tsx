import { useState } from 'react';
import { InsightIcon, StockIcon } from '../../assets/icons';
import { BALANCE } from '../../content/balance';
import { COWORKERS, COWORKER_BY_ID } from '../../content/coworkers';
import { t } from '../../content/strings/i18n';
import {
  automationStatus,
  canUpgradeCard,
  cardUpgradeCost,
  dupesNeeded,
  headhuntCost,
  type PackCard,
} from '../../engine/coworkers';
import { formatDuration } from '../../engine/format';
import { useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, Modal } from '../components/basics';
import { CoworkerCard, RARITY_STYLE } from '../components/CoworkerCard';
import { cardEffects, cardName, deptName } from '../helpers';

function EffectList({ id, level }: { id: string; level: number }) {
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 4 }}>
      {cardEffects(id, level).map((e, i) => (
        <li key={i} style={{ font: '800 14px var(--font-body)', color: e.negative ? '#B42318' : '#1F7A35', display: 'flex', gap: 6 }}>
          <span aria-hidden="true">{e.negative ? '▼' : '▲'}</span>
          {e.text}
        </li>
      ))}
    </ul>
  );
}

export function CardDetailModal({ id }: { id: string }) {
  const cfg = COWORKER_BY_ID[id];
  const level = useGame((s) => s.cards[id]?.level ?? 0);
  const have = useGame((s) => s.cards[id]?.dupes ?? 0);
  const benched = useGame((s) => s.cards[id]?.benched ?? false);
  const canUp = useGame((s) => canUpgradeCard(s, id));
  const auto = useGame((s) => automationStatus(s, id));
  const autoLeft = useGame((s) => {
    const c = s.cards[id];
    if (!c) return 0;
    if (auto === 'active' && c.activeUntil) return c.activeUntil - s.time;
    if (auto === 'away' && c.awayUntil) return c.awayUntil - s.time;
    return 0;
  });
  const insights = useGame((s) => s.insights);
  const store = useGameStore();
  const owned = level > 0;
  const need = dupesNeeded(id, Math.max(1, level));
  const cost = cardUpgradeCost(id, Math.max(1, level));
  const hhCost = headhuntCost(id);
  const cannotBench = cfg.effects.some((e) => e.stat === 'cannotBench');
  const close = () => store.openModal(null);

  return (
    <Modal title={cardName(id)} onClose={close} headBg={RARITY_STYLE[cfg.rarity].frame} headColor="var(--outline)"
      kicker={<div style={{ font: '900 12px var(--font-body)', color: 'var(--outline)', letterSpacing: '0.08em' }}>{t(`coworkers.rarity.${cfg.rarity}`).toUpperCase()} · {t(`coworkers.buff.${cfg.buff}`).toUpperCase()}</div>}>
      <div style={{ display: 'flex', gap: 12 }}>
        <div style={{ width: 120, flexShrink: 0 }}>
          <CoworkerCard id={id} level={level} have={have} need={need} owned={owned} benched={benched} showProgress={false} />
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="card-white" style={{ padding: '8px 10px' }}>
            <div style={{ font: '900 13px var(--font-body)', marginBottom: 4 }}>{t('coworkers.effects')}</div>
            <EffectList id={id} level={Math.max(1, level)} />
          </div>
          <div style={{ font: '700 13px/1.35 var(--font-body)', fontStyle: 'italic', color: 'var(--text-soft)' }}>“{t(`card.${id}.flavor`)}”</div>
          <div style={{ font: '800 12px var(--font-body)', color: 'var(--text-soft)' }}>{t('coworkers.dept', { dept: deptName(cfg.dept) })}</div>
        </div>
      </div>
      {owned && (
        <>
          <div style={{ font: '800 13px var(--font-body)' }}>{t('coworkers.needDupes', { have, need })}</div>
          <ChunkyButton tone={canUp ? 'green' : 'grey'} disabled={!canUp} onClick={() => store.upgradeCoworker(id)} className={canUp ? 'glow' : ''}>
            <InsightIcon size={18} /> {t('coworkers.upgrade', { n: cost })}
          </ChunkyButton>
          {auto !== 'none' && (
            <ChunkyButton tone={auto === 'ready' ? 'gold' : 'grey'} disabled={auto !== 'ready'} onClick={() => store.automate(id)}>
              {auto === 'ready' ? t('coworkers.putToWork') : auto === 'active' ? t('coworkers.working', { time: formatDuration(autoLeft) }) : t('coworkers.away', { time: formatDuration(autoLeft) })}
            </ChunkyButton>
          )}
          {cannotBench ? (
            <div style={{ font: '800 13px var(--font-body)', color: 'var(--gold)', textAlign: 'center' }}>{t('coworkers.cannotBench')}</div>
          ) : (
            <ChunkyButton tone="dark" onClick={() => store.benchCoworker(id)}>
              {benched ? t('coworkers.unbench') : t('coworkers.bench')}
            </ChunkyButton>
          )}
        </>
      )}
      <ChunkyButton tone={insights >= hhCost ? 'blue' : 'grey'} disabled={insights < hhCost} onClick={() => store.headhuntCard(id)}>
        <InsightIcon size={18} /> {t('coworkers.headhuntBuy', { n: hhCost })}
      </ChunkyButton>
    </Modal>
  );
}

function Odds() {
  const r = BALANCE.dropRates;
  return (
    <div className="card-white" style={{ padding: '8px 10px' }}>
      <div style={{ font: '900 13px var(--font-body)', marginBottom: 2 }}>{t('coworkers.oddsTitle')}</div>
      <div style={{ font: '700 13px/1.4 var(--font-body)' }}>{t('coworkers.odds', { free: r.free, full: r.full, key: r.key, nephew: r.nephew })}</div>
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
      <div style={{ font: '800 14px var(--font-body)' }}>{t('coworkers.packBody', { n: BALANCE.packSize })}</div>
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

/** Card flip reveal for a freshly opened pack. */
export function PackModal({ cards }: { cards: PackCard[] }) {
  const [revealed, setRevealed] = useState<boolean[]>(() => cards.map(() => false));
  const close = useGameStore((s) => () => s.openModal(null));
  const levels = useGame((s) => cards.map((c) => s.cards[c.id]?.level ?? 1).join(','));
  const allOpen = revealed.every(Boolean);
  const lv = levels.split(',').map(Number);
  return (
    <Modal title={t('coworkers.packTitle')} headBg="#9E7BEA">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10, perspective: 800 }}>
        {cards.map((c, i) => (
          <div
            key={i}
            onClick={() => setRevealed((r) => r.map((v, j) => (j === i ? true : v)))}
            style={{ position: 'relative', height: 190, cursor: 'pointer', transformStyle: 'preserve-3d', transition: 'transform 0.5s', transform: revealed[i] ? 'rotateY(180deg)' : 'none' }}
            role="button"
            aria-label={revealed[i] ? cardName(c.id) : t('coworkers.tapToReveal')}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backfaceVisibility: 'hidden',
                background: 'repeating-linear-gradient(45deg, #7A4FD6 0 10px, #9E7BEA 10px 20px)',
                border: '4px solid var(--outline)',
                borderRadius: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span className="ol" style={{ fontSize: 30 }}>
                CV
              </span>
            </div>
            <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', paddingTop: 8 }}>
              <CoworkerCard id={c.id} level={lv[i]} have={0} need={1} owned showProgress={false} />
              <div className="ol ol-sm" style={{ textAlign: 'center', fontSize: 14, marginTop: 4, color: c.isNew ? 'var(--gold)' : 'var(--insight)' }}>
                {c.isNew ? t('coworkers.newCard') : t('coworkers.dupe')}
              </div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ font: '800 12px var(--font-body)', color: 'var(--text-soft)', textAlign: 'center' }}>{allOpen ? '' : t('coworkers.tapToReveal')}</div>
      <ChunkyButton onClick={allOpen ? close : () => setRevealed(cards.map(() => true))}>{allOpen ? t('coworkers.collect') : t('coworkers.tapToReveal')}</ChunkyButton>
    </Modal>
  );
}

export function HeadhuntModal() {
  const insights = useGame((s) => s.insights);
  const openModal = useGameStore((s) => s.openModal);
  const close = () => openModal(null);
  return (
    <Modal title={t('coworkers.headhuntTitle')} onClose={close} headBg="var(--blue)">
      <div style={{ font: '800 14px var(--font-body)' }}>{t('coworkers.headhuntBody')}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {COWORKERS.map((c) => {
          const cost = headhuntCost(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => openModal({ type: 'card', id: c.id })}
              className="card-white"
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderLeft: `10px solid ${RARITY_STYLE[c.rarity].frame}`, minHeight: 44 }}
            >
              <span style={{ font: '900 14px var(--font-body)', textAlign: 'left' }}>{cardName(c.id)}</span>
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
