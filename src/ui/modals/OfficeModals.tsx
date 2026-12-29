import { BALANCE } from '../../content/balance';
import { DEPARTMENTS, DEPT_IDS, type DeptId } from '../../content/departments';
import { GEN_ICONS, Icon } from '../../assets/icons';
import { t } from '../../content/strings/i18n';
import { formatDuration, formatInt, formatNumber } from '../../engine/format';
import { buyCount } from '../../engine/production';
import type { OfflineReport } from '../../engine/offline';
import { boostAdGainMs, boostAdWaitMs, canWatchBoostAd } from '../../engine/modifiers';
import { getMods, useGame, useGameStore } from '../../store/gameStore';
import { ChunkyButton, Modal, OutlinedText, SpeechBubble } from '../components/basics';
import { resName, titleCase } from '../helpers';

/** "4H", "3H 57M", "45M". */
function hoursMinutes(ms: number): string {
  const m = Math.floor(ms / 60000);
  const h = Math.floor(m / 60);
  return h && m % 60 ? `${h}H ${m % 60}M` : h ? `${h}H` : `${m}M`;
}

/** Warning before a purchase that barely changes anything (e.g. 600 more on top of 1M). */
export function ConfirmBuyModal({ dept, tier }: { dept: DeptId; tier: number }) {
  const notation = useGame((s) => s.settings.notation);
  const info = useGame((s) => {
    const n = buyCount(s, dept, tier, useGameStore.getState().buyAmount, getMods());
    const owned = s.depts[dept].gens[tier].owned;
    const pct = owned.gt(0) ? n.div(owned).toNumber() * 100 : 0;
    return JSON.stringify({ n: formatInt(n, notation), owned: formatInt(owned, notation), pct: pct < 0.01 ? '<0.01' : pct.toFixed(2) });
  });
  const { n, owned, pct } = JSON.parse(info) as { n: string; owned: string; pct: string };
  const confirm = useGameStore((s) => s.confirmPointlessBuy);
  const close = useGameStore((s) => () => s.openModal(null));
  return (
    <Modal title={t('confirmBuy.title')} onClose={close} headBg="var(--gold)" headColor="var(--outline)">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Icon spec={GEN_ICONS[DEPARTMENTS[dept].tiers[tier].icon]} size={56} />
        <div style={{ font: '800 15px/1.35 var(--font-body)' }}>{t('confirmBuy.body', { owned, n, pct, name: titleCase(t(`gen.${dept}.${tier}.plural`)) })}</div>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <ChunkyButton tone="grey" onClick={close} style={{ flex: 1 }}>
          {t('confirmBuy.no')}
        </ChunkyButton>
        <ChunkyButton tone="green" onClick={() => confirm(dept, tier)} style={{ flex: 1 }}>
          {t('confirmBuy.yes')}
        </ChunkyButton>
      </div>
      <div style={{ font: '800 13px/1.35 var(--font-body)', color: 'var(--text-soft)', textAlign: 'center' }}>{t('confirmBuy.note')}</div>
    </Modal>
  );
}

export function BoostModal() {
  const left = useGame((s) => (s.time < s.boostUntil ? s.boostUntil - s.time : 0));
  const coffeeBreak = useGameStore((s) => s.coffeeBreak);
  const busy = useGameStore((s) => s.adBusy);
  const canWatch = useGame((s) => canWatchBoostAd(s));
  const wait = useGame((s) => boostAdWaitMs(s));
  const gain = useGame((s) => Math.floor(boostAdGainMs(s) / 60000) * 60000);
  const close = useGameStore((s) => () => s.openModal(null));
  return (
    <Modal title={t('boost.title')} onClose={busy ? undefined : close} headBg="var(--green)">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Icon spec={GEN_ICONS.mug} size={64} />
        <div style={{ font: '800 15px/1.35 var(--font-body)' }}>{t('boost.body')}</div>
      </div>
      {left > 0 && <div style={{ font: '800 14px var(--font-body)', color: 'var(--gold)' }}>{t('boost.active', { time: formatDuration(left) })}</div>}
      <ChunkyButton tone={canWatch && !busy ? 'green' : 'grey'} disabled={!canWatch || busy} onClick={() => void coffeeBreak()} style={{ width: '100%', flexDirection: 'column', gap: 0 }}>
        <span>{t('boost.watch', { time: hoursMinutes(canWatch ? gain : BALANCE.boostDurationSec * 1000) })}</span>
        <span style={{ fontSize: 13 }}>{busy ? t('ads.loading') : t('ads.watch')}</span>
      </ChunkyButton>
      <div style={{ font: '800 13px/1.35 var(--font-body)', color: 'var(--text-soft)', textAlign: 'center' }}>
        {canWatch ? t('boost.max') : t('boost.full', { time: formatDuration(wait) })}
      </div>
    </Modal>
  );
}

/** TAP x10: a rewarded ad multiplies every tap combo by 10 for 3 minutes. */
export function TapBoostModal() {
  const left = useGame((s) => (s.time < s.tapBoostUntil ? formatDuration(s.tapBoostUntil - s.time) : ''));
  const start = useGameStore((s) => s.startTapBoost);
  const busy = useGameStore((s) => s.adBusy);
  const close = useGameStore((s) => () => s.openModal(null));
  const off = busy || !!left;
  return (
    <Modal title={t('tapBoost.title')} onClose={busy ? undefined : close} headBg="var(--gold)">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span className="ol" style={{ fontSize: 40, color: 'var(--gold)', transform: 'rotate(-6deg)' }}>x10</span>
        <div style={{ font: '800 15px/1.35 var(--font-body)' }}>{t('tapBoost.body')}</div>
      </div>
      <ChunkyButton tone={off ? 'grey' : 'green'} disabled={off} onClick={() => void start()} style={{ width: '100%', flexDirection: 'column', gap: 0 }}>
        <span>{left ? t('tapBoost.active', { time: left }) : t('tapBoost.watch')}</span>
        {!left && <span style={{ fontSize: 13 }}>{busy ? t('ads.loading') : t('ads.watch')}</span>}
      </ChunkyButton>
    </Modal>
  );
}

export function WelcomeModal({ report }: { report: OfflineReport }) {
  const notation = useGame((s) => s.settings.notation);
  const close = useGameStore((s) => s.closeModal);
  const emails = report.produced.comms;
  const fmt = (v: Parameters<typeof formatNumber>[0]) => formatNumber(v, notation);
  return (
    <Modal title={t('welcome.title')} headBg="var(--green)" onClose={close}>
      <SpeechBubble name={t('hr.short')}>
        {emails.gt(0)
          ? t('welcome.team', { emails: fmt(emails), unread: fmt(emails.mul(0.003).floor().add(1)) })
          : t('welcome.teamNoEmails')}
      </SpeechBubble>
      <div style={{ font: '800 14px var(--font-body)', color: 'var(--text-soft)' }}>
        {t('welcome.away', { time: formatDuration(report.awaySec * 1000) })}
        {report.capped && <> {t('welcome.capped', { h: Math.round(report.creditedSec / 3600) })}</>}
      </div>
      {report.visGained.gt(0) && (
        <div className="card-white" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ font: '900 14px var(--font-body)' }}>{t('welcome.earned')}</span>
          <OutlinedText size={20} color="var(--gold)">
            +{fmt(report.visGained)}
          </OutlinedText>
        </div>
      )}
      <div className="card-white">
        <div style={{ font: '900 14px var(--font-body)', marginBottom: 4 }}>{t('welcome.produced')}</div>
        {DEPT_IDS.filter((d) => report.produced[d].gt(0)).map((d) => (
          <div key={d} style={{ display: 'flex', justifyContent: 'space-between', font: '800 14px var(--font-body)' }}>
            <span>{resName(d)}</span>
            <span>+{fmt(report.produced[d])}</span>
          </div>
        ))}
      </div>
      <div style={{ font: '800 13px var(--font-body)', color: 'var(--green)' }}>✔ {t('welcome.morale')}</div>
      <ChunkyButton onClick={close} style={{ width: '100%' }}>
        {t('welcome.collect')}
      </ChunkyButton>
    </Modal>
  );
}
